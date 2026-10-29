const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization"
};
const json = (data, status=200) => new Response(JSON.stringify(data), {
  status, headers: {...cors, "Content-Type":"application/json; charset=utf-8"}
});
async function tokenFor(password, secret) {
  const data = new TextEncoder().encode(password + ":" + secret);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
async function isAdmin(request, env) {
  const got = request.headers.get("Authorization") || "";
  const expected = await tokenFor(env.ADMIN_PASSWORD || "", env.ADMIN_PASSWORD || "unset");
  return !!env.ADMIN_PASSWORD && got === "Bearer " + expected;
}
export default {
 async fetch(request, env) {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") return new Response(null,{headers:cors});
  if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
  try {
   if (url.pathname === "/api/menu" && request.method === "GET") {
    const {results} = await env.DB.prepare("SELECT id,name,category,description,price,unit,stock,image FROM products WHERE active=1 ORDER BY id").all();
    const totals = await env.DB.prepare("SELECT COUNT(*) AS total_orders FROM orders").first();
    return json({products:results, totalOrders:totals?.total_orders || 0});
   }
   const publicOrderMatch=url.pathname.match(/^\/api\/orders\/(\d+)$/);
   if (publicOrderMatch && request.method === "GET") {
    const order=await env.DB.prepare("SELECT id,customer_name,total,status,created_at,ready_at FROM orders WHERE id=?").bind(Number(publicOrderMatch[1])).first();
    if (!order) return json({error:"Bunday buyurtma raqami topilmadi."},404);
    const {results}=await env.DB.prepare("SELECT product_name,qty,unit,unit_price,line_total FROM order_items WHERE order_id=?").bind(order.id).all();
    return json({order,items:results});
   }
   if (url.pathname === "/api/orders" && request.method === "POST") {
    const body = await request.json();
    const name = String(body.name||"").trim().slice(0,80);
    const phone = String(body.phone||"").trim().slice(0,30);
    const note = String(body.note||"").trim().slice(0,200);
    const items = Array.isArray(body.items) ? body.items : [];
    if (!name || !items.length) return json({error:"Ism va kamida bitta taom kiriting."},400);
    if (items.length > 30) return json({error:"Buyurtmada taomlar soni juda ko‘p."},400);
    const lines=[]; let total=0;
    for (const item of items) {
      const id=Number(item.id), qty=Math.floor(Number(item.qty));
      if (!Number.isInteger(id)||qty<1||qty>100) return json({error:"Taom miqdori noto‘g‘ri."},400);
      const p=await env.DB.prepare("SELECT id,name,price,unit,stock,active FROM products WHERE id=?").bind(id).first();
      if (!p||!p.active) return json({error:"Taom topilmadi."},400);
      if (p.stock<qty) return json({error:`${p.name}: yetarli zaxira yo‘q. Qoldiq: ${p.stock} ${p.unit}.`},409);
      lines.push({...p,qty,line_total:p.price*qty}); total+=p.price*qty;
    }
    // Reserve stock; if any item fails, refund earlier reservations.
    const reserved=[];
    for (const line of lines) {
      const res=await env.DB.prepare("UPDATE products SET stock=stock-? WHERE id=? AND stock>=?").bind(line.qty,line.id,line.qty).run();
      if (!res.meta?.changes) {
       for (const r of reserved) await env.DB.prepare("UPDATE products SET stock=stock+? WHERE id=?").bind(r.qty,r.id).run();
       return json({error:`${line.name} zaxirasi o‘zgardi. Menyuni yangilang.`},409);
      }
      reserved.push(line);
    }
    const result=await env.DB.prepare("INSERT INTO orders(customer_name,phone,pickup_note,total,status) VALUES(?,?,?,?, 'Yangi')").bind(name,phone,note,total).run();
    const orderId=result.meta.last_row_id;
    for (const line of lines) {
      await env.DB.prepare("INSERT INTO order_items(order_id,product_id,product_name,qty,unit,unit_price,line_total) VALUES(?,?,?,?,?,?,?)")
       .bind(orderId,line.id,line.name,line.qty,line.unit,line.price,line.line_total).run();
    }
    return json({ok:true,orderId,total,message:"Buyurtma qabul qilindi."},201);
   }
   if (url.pathname === "/api/admin/login" && request.method === "POST") {
    const body=await request.json();
    if (!env.ADMIN_PASSWORD) return json({error:"ADMIN_PASSWORD secret sozlanmagan."},503);
    const expected=await tokenFor(env.ADMIN_PASSWORD,env.ADMIN_PASSWORD);
    const got=await tokenFor(String(body.password||""),env.ADMIN_PASSWORD);
    return got===expected ? json({ok:true,token:expected}) : json({error:"Parol noto‘g‘ri."},401);
   }
   if (url.pathname.startsWith("/api/admin/")) {
    if (!await isAdmin(request,env)) return json({error:"Admin uchun kirish talab qilinadi."},401);
    if (url.pathname==="/api/admin/orders" && request.method==="GET") {
      const {results}=await env.DB.prepare("SELECT * FROM orders ORDER BY CASE status WHEN 'Yangi' THEN 0 WHEN 'Tayyorlanmoqda' THEN 1 ELSE 2 END, id DESC LIMIT 200").all();
      for (const o of results) {
       const r=await env.DB.prepare("SELECT product_name,qty,unit,unit_price,line_total FROM order_items WHERE order_id=?").bind(o.id).all();
       o.items=r.results;
      }
      const summary=await env.DB.prepare("SELECT COUNT(*) total_orders, SUM(CASE WHEN status='Yangi' THEN 1 ELSE 0 END) new_orders, SUM(CASE WHEN status='Tayyor' THEN 1 ELSE 0 END) ready_orders FROM orders").first();
      return json({orders:results,summary});
    }
    if (url.pathname==="/api/admin/products" && request.method==="GET") {
      const {results}=await env.DB.prepare("SELECT * FROM products ORDER BY id").all();
      return json({products:results});
    }
    const productionMatch=url.pathname.match(/^\/api\/admin\/products\/(\d+)\/production$/);
    if (productionMatch && request.method==="POST") {
      const id=Number(productionMatch[1]), b=await request.json();
      const qty=Math.floor(Number(b.qty));
      if (!Number.isInteger(qty)||qty<1||qty>100000) return json({error:"Tayyorlangan miqdor 1 dan 100000 gacha bo‘lishi kerak."},400);
      const res=await env.DB.prepare("UPDATE products SET stock=stock+? WHERE id=?").bind(qty,id).run();
      if (!res.meta?.changes) return json({error:"Mahsulot topilmadi."},404);
      return json({ok:true});
    }
    const productMatch=url.pathname.match(/^\/api\/admin\/products\/(\d+)$/);
    if (productMatch && request.method==="PATCH") {
      const id=Number(productMatch[1]), b=await request.json();
      const stock=Math.floor(Number(b.stock)), price=Math.floor(Number(b.price));
      if (!Number.isInteger(stock)||stock<0||stock>100000||!Number.isInteger(price)||price<0) return json({error:"Narx yoki qoldiq noto‘g‘ri."},400);
      await env.DB.prepare("UPDATE products SET stock=?,price=? WHERE id=?").bind(stock,price,id).run();
      return json({ok:true});
    }
    const orderMatch=url.pathname.match(/^\/api\/admin\/orders\/(\d+)$/);
    if (orderMatch && request.method==="PATCH") {
      const status=String((await request.json()).status||"");
      if (!["Yangi","Tayyorlanmoqda","Tayyor","Bekor qilindi"].includes(status)) return json({error:"Holat noto‘g‘ri."},400);
      await env.DB.prepare("UPDATE orders SET status=?, ready_at=CASE WHEN ?='Tayyor' THEN datetime('now') ELSE ready_at END WHERE id=?").bind(status,status,Number(orderMatch[1])).run();
      return json({ok:true});
    }
   }
   return json({error:"API endpoint topilmadi."},404);
  } catch(e) {
   return json({error:"Server xatosi. D1 migratsiyasi va sozlamalarni tekshiring.", detail:String(e?.message||e)},500);
  }
 }
};
