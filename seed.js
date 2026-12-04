require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const User = require('./src/models/User');
const Car = require('./src/models/Car');
const TestDrive = require('./src/models/TestDrive');

const cars = [
  { brand: 'Toyota', model: 'Supra GR', year: 2024, price: 58000, mileage: 0, fuelType: 'Petrol', transmission: 'Automatic', condition: 'New', color: 'Red', isFeatured: true, description: 'Iconic sports coupe.', specifications: { engine: '3.0L Turbo I6', horsepower: 382, seats: 2 } },
  { brand: 'BMW', model: 'M4', year: 2023, price: 79000, mileage: 0, fuelType: 'Petrol', transmission: 'Automatic', condition: 'New', color: 'Black', isFeatured: true, description: 'High performance coupe.', specifications: { engine: '3.0L Twin-Turbo I6', horsepower: 473, seats: 4 } },
  { brand: 'Mercedes', model: 'C300', year: 2021, price: 36000, mileage: 42000, fuelType: 'Petrol', transmission: 'Automatic', condition: 'Used', color: 'Silver', description: 'Comfortable luxury sedan.', specifications: { engine: '2.0L Turbo I4', horsepower: 255, seats: 5 } },
  { brand: 'Porsche', model: '911 Carrera', year: 2024, price: 115000, mileage: 0, fuelType: 'Petrol', transmission: 'Automatic', condition: 'New', color: 'Yellow', isFeatured: true, description: 'The legend.', specifications: { engine: '3.0L Twin-Turbo F6', horsepower: 379, seats: 4 } },
  { brand: 'Tesla', model: 'Model 3', year: 2023, price: 42000, mileage: 12000, fuelType: 'Electric', transmission: 'Automatic', condition: 'Used', color: 'White', isFeatured: true, description: 'Electric sedan.', specifications: { engine: 'Dual Motor', horsepower: 480, seats: 5 } },
  { brand: 'Toyota', model: 'Corolla', year: 2020, price: 16500, mileage: 68000, fuelType: 'Hybrid', transmission: 'Automatic', condition: 'Used', color: 'Blue', description: 'Reliable daily driver.', specifications: { engine: '1.8L Hybrid', horsepower: 121, seats: 5 } },
  { brand: 'Audi', model: 'A4', year: 2022, price: 33000, mileage: 30000, fuelType: 'Diesel', transmission: 'Manual', condition: 'Used', color: 'Grey', description: 'Sporty sedan.', specifications: { engine: '2.0L TDI', horsepower: 188, seats: 5 } },
  { brand: 'Mercedes', model: 'G63 AMG', year: 2024, price: 180000, mileage: 0, fuelType: 'Petrol', transmission: 'Automatic', condition: 'New', color: 'Black', isFeatured: true, description: 'Luxury off-roader.', specifications: { engine: '4.0L V8 Biturbo', horsepower: 577, seats: 5 } },
  { brand: 'BMW', model: '320i', year: 2019, price: 21000, mileage: 90000, fuelType: 'Petrol', transmission: 'Manual', condition: 'Used', color: 'White', description: 'Great handling.', specifications: { engine: '2.0L Turbo I4', horsepower: 184, seats: 5 } },
  { brand: 'Ford', model: 'Mustang GT', year: 2022, price: 45000, mileage: 15000, fuelType: 'Petrol', transmission: 'Manual', condition: 'Used', color: 'Blue', isAvailable: false, description: 'American muscle (sold).', specifications: { engine: '5.0L V8', horsepower: 450, seats: 4 } },
];

(async () => {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to seed in production');
    process.exit(1);
  }
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is missing. Copy .env.example to .env');
    process.exit(1);
  }
  await connectDB();
  await Promise.all([User.deleteMany(), Car.deleteMany(), TestDrive.deleteMany()]);

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@autovault.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin12345';
  const admin = await User.create({ name: 'Admin', email: adminEmail, password: adminPassword, role: 'admin' });
  await User.create({ name: 'Demo User', email: 'user@autovault.com', password: 'User12345', phone: '0500000000' });

  await Car.insertMany(cars.map((c) => ({ ...c, createdBy: admin._id })));

  console.log(`Seeded ${cars.length} cars`);
  console.log(`Admin: ${adminEmail} / ${adminPassword}`);
  console.log('User : user@autovault.com / User12345');
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
