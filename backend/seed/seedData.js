// backend/seed/seedData.js
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { supabase } from '../config/supabase.js';

async function seedStaff() {
  const staffAccounts = [
    {
      name: 'Super Admin',
      email: (process.env.SUPERADMIN_EMAIL || 'satyamgupta776683@gmail.com').toLowerCase(),
      password: process.env.SUPERADMIN_PASSWORD || 'Satyam@746200',
      role: 'SuperAdmin',
    },
    {
      name: 'News Editor (Admin)',
      email: (process.env.ADMIN_EMAIL || 'satyam67.sg@gmail.com').toLowerCase(),
      password: process.env.ADMIN_PASSWORD || 'Pihu@746200',
      role: 'Admin',
    },
  ];

  for (const acc of staffAccounts) {
    const hashedPassword = await bcrypt.hash(acc.password, 10);
    const { error } = await supabase
      .from('users')
      .upsert(
        {
          name: acc.name,
          email: acc.email,
          password: hashedPassword,
          role: acc.role,
          is_active: true,
        },
        { onConflict: 'email' }
      );

    if (error) {
      console.error(`Failed to seed ${acc.role}:`, error.message);
    } else {
      console.log(`Seeded ${acc.role}: ${acc.email}`);
    }
  }
}

seedStaff();