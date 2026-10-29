CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL CHECK(price >= 0),
  unit TEXT NOT NULL DEFAULT 'dona',
  stock INTEGER NOT NULL DEFAULT 0 CHECK(stock >= 0),
  image TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  pickup_note TEXT NOT NULL DEFAULT '',
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'Yangi',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  ready_at TEXT
);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL,
  product_name TEXT NOT NULL,
  qty INTEGER NOT NULL,
  unit TEXT NOT NULL,
  unit_price INTEGER NOT NULL,
  line_total INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
INSERT INTO products (name,category,description,price,unit,stock,image) VALUES
('Osh','Milliy taom','O‘zbek palovi, sabzi va go‘sht bilan',25000,'porsiya',25,'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700'),
('Manti','Milliy taom','Bug‘da pishirilgan go‘shtli manti',6000,'dona',60,'https://images.unsplash.com/photo-1547592180-85f173990554?w=700'),
('Lag‘mon','Milliy taom','Qo‘l cho‘zma lag‘mon',22000,'porsiya',20,'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=700'),
('Sho‘rva','Milliy taom','Go‘shtli sabzavot sho‘rva',18000,'porsiya',18,'https://images.unsplash.com/photo-1547592180-85f173990554?w=700'),
('Norin','Milliy taom','An’anaviy norin',24000,'porsiya',12,'https://images.unsplash.com/photo-1547592180-85f173990554?w=700'),
('Qozon kabob','Milliy taom','Kartoshka va go‘sht',30000,'porsiya',15,'https://images.unsplash.com/photo-1544025162-d76694265947?w=700'),
('Chuchvara','Milliy taom','Uy chuchvarasi',20000,'porsiya',20,'https://images.unsplash.com/photo-1547592180-85f173990554?w=700'),
('Mastava','Milliy taom','Guruchli go‘sht sho‘rva',17000,'porsiya',16,'https://images.unsplash.com/photo-1547592180-85f173990554?w=700'),
('Dimlama','Milliy taom','Sabzavot va go‘sht dimlamasi',23000,'porsiya',14,'https://images.unsplash.com/photo-1544025162-d76694265947?w=700'),
('Somsa','Milliy taom','Tandirda pishgan go‘shtli somsa',7000,'dona',40,'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=700'),
('Ko‘k choy','Ichimlik','Choynakda damlangan ko‘k choy',5000,'choynak',30,'https://images.unsplash.com/photo-1544787219-7f47810f0ad6?w=700'),
('Suv','Ichimlik','500 ml ichimlik suvi',3000,'dona',50,'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=700'),
('Kompot','Ichimlik','Uy kompot',6000,'stakan',25,'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=700');
