import dotenv from "dotenv";
dotenv.config();
import connectDB from "../config/db";
import Employee from "../models/Employee";

const seedSuperAdmin = async () => {
  await connectDB();

  if (!process.env.SEED_ADMIN_EMAIL || !process.env.SEED_ADMIN_PASSWORD) {
    console.error(
      "Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in server/.env",
    );
    process.exit(1);
  }

  const existing = await Employee.findOne({ role: "super_admin" });
  if (existing) {
    console.log("Super Admin already exists:", existing.email);
    process.exit(0);
  }

  const admin = await Employee.create({
    employeeId: "EMP0001",
    name: "System Administrator",
    email: process.env.SEED_ADMIN_EMAIL,
    password: process.env.SEED_ADMIN_PASSWORD,
    phone: "9999999999",
    department: "Administration",
    designation: "Super Admin",
    salary: 100000,
    joiningDate: new Date(),
    status: "active",
    role: "super_admin",
    reportingManager: null,
    profileImage: "",
    isDeleted: false,
  });

  console.log("Super Admin created:", admin.email);
};

seedSuperAdmin().catch((err) => {
  console.error(err);
  process.exit(1);
});
