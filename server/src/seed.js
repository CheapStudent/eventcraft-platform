import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import Organization from './models/Organization.js';
import Event from './models/Event.js';
import TicketCategory from './models/TicketCategory.js';
import { hashPassword } from './utils/authUtils.js';
import { ensureSeededAdmin } from './controllers/adminController.js';
import { buildDefaultLandingConfig } from './utils/eventUtils.js';

async function seed() {
  try {
    await connectDB();
    await ensureSeededAdmin();

    const demoEmail = 'demo@codespark.in';
    let org = await Organization.findOne({ email: demoEmail });

    if (!org) {
      const passwordHash = await hashPassword('Demo@1234');
      org = await Organization.create({
        name: 'CodeSpark Club',
        email: demoEmail,
        phone: '+91 9876543210',
        passwordHash,
        description: 'Student tech community hosting hackathons, conferences, and workshops.',
        isActive: true,
      });
      console.log('Seeded demo organization:', demoEmail);
    } else {
      console.log('Demo organization already exists:', demoEmail);
    }

    const demoSlug = 'techfest-2027';
    let event = await Event.findOne({ slug: demoSlug });

    if (!event) {
      const eventDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const regStartDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const regEndDate = new Date(Date.now() + 29 * 24 * 60 * 60 * 1000);

      const landingConfig = buildDefaultLandingConfig({
        title: 'TechFest 2027',
        description:
          'Join builders, designers, and engineers for a full-day hands-on technology summit.',
        venue: 'Main Auditorium, Delhi',
        mode: 'offline',
        organizerName: org.name,
        contactEmail: org.email,
        contactPhone: org.phone,
      });

      landingConfig.hero.highlights = [
        'Free Entry Passes',
        'Hands-on AI & Web Workshops',
        'Digital QR Ticket + Certificate',
      ];

      event = await Event.create({
        organizationId: org._id,
        slug: demoSlug,
        title: 'TechFest 2027',
        description:
          'Join builders, designers, and engineers for a full-day hands-on technology summit.',
        category: 'Technology',
        eventDate,
        startTime: '10:00',
        endTime: '17:00',
        mode: 'offline',
        venue: 'Main Auditorium, Delhi',
        organizerName: org.name,
        contactEmail: org.email,
        contactPhone: org.phone,
        status: 'published',
        maxCapacity: 200,
        regStartDate,
        regEndDate,
        landingConfig,
        formSchema: [
          {
            id: 'field-full-name',
            label: 'Full Name',
            type: 'short_text',
            required: true,
            placeholder: 'Enter your full name',
            options: [],
          },
          {
            id: 'field-email',
            label: 'Email Address',
            type: 'email',
            required: true,
            placeholder: 'you@example.com',
            options: [],
          },
          {
            id: 'field-phone',
            label: 'Mobile Number',
            type: 'phone',
            required: true,
            placeholder: '+91 9876543210',
            options: [],
          },
          {
            id: 'field-college',
            label: 'College / University',
            type: 'short_text',
            required: true,
            placeholder: 'Enter your college or company',
            options: [],
          },
          {
            id: 'field-year',
            label: 'Year of Study',
            type: 'dropdown',
            required: true,
            placeholder: '',
            options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Working Professional'],
          },
        ],
      });

      await TicketCategory.insertMany([
        {
          eventId: event._id,
          name: 'Student Pass',
          description: 'Free general entry for students',
          quantity: 150,
          bookedCount: 0,
        },
        {
          eventId: event._id,
          name: 'VIP / Mentor Pass',
          description: 'Priority front-row seating',
          quantity: 50,
          bookedCount: 0,
        },
      ]);

      console.log('Seeded published demo event: /event/techfest-2027');
    } else {
      console.log('Demo event already exists: /event/techfest-2027');
    }

    await mongoose.disconnect();
    console.log('Seeding finished cleanly.');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
}

seed();
