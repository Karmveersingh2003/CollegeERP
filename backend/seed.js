require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User.model');
const College = require('./models/College.model');
const connectDB = require('./config/db');

const users = [
  { name: 'Super Admin',   email: 'superadmin@erp.com', password: 'Admin@123',  role: 'superadmin' },
  { name: 'Admin User',    email: 'admin@erp.com',      password: 'Admin@123',  role: 'admin' },
  { name: 'Clerk User',    email: 'clerk@erp.com',      password: 'Clerk@123',  role: 'clerk' },
];

(async () => {
  await connectDB();

  // Create a default college first (needed for clerk + collegeadmin)
  let college = await College.findOne({ code: 'DEFAULT' });
  if (!college) {
    college = await College.create({
      name: 'Default College',
      code: 'DEFAULT',
      address: 'Main Street',
      phone: '9999999999',
      email: 'college@erp.com',
      principal: 'Principal Name',
    });
    console.log('✅ Default College created');
  }

  for (const u of users) {
    const exists = await User.findOne({ email: u.email });
    if (exists) {
      console.log(`⚠  Already exists: ${u.email}`);
      continue;
    }
    await User.create(u);
    console.log(`✅ Created [${u.role}] → ${u.email} / ${u.password}`);
  }

  // CollegeAdmin linked to the default college
  const caExists = await User.findOne({ email: 'collegeadmin@erp.com' });
  if (!caExists) {
    await User.create({
      name: 'College Admin',
      email: 'collegeadmin@erp.com',
      password: 'College@123',
      role: 'collegeadmin',
      college: college._id,
    });
    console.log(`✅ Created [collegeadmin] → collegeadmin@erp.com / College@123`);
  } else {
    console.log('⚠  Already exists: collegeadmin@erp.com');
  }

  // Also link clerk to the default college
  await User.findOneAndUpdate({ email: 'clerk@erp.com' }, { college: college._id });

  console.log('\n─────────────────────────────────────────');
  console.log('  LOGIN CREDENTIALS');
  console.log('─────────────────────────────────────────');
  console.log('  SuperAdmin   → superadmin@erp.com  / Admin@123');
  console.log('  Admin        → admin@erp.com        / Admin@123');
  console.log('  Clerk        → clerk@erp.com        / Clerk@123');
  console.log('  CollegeAdmin → collegeadmin@erp.com / College@123');
  console.log('─────────────────────────────────────────\n');

  process.exit();
})();
