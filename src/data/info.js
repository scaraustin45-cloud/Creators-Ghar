// The privacy, terms and contact pages. Every sentence has its Nepali version in lib/nepali.js.
// If the site starts doing something new with people's details, the privacy page has to say so.
export const INFO = {
  privacy: {
    title: 'Your privacy',
    intro: 'What we keep, who can see it, and how to have it deleted.',
    parts: [
      ['What everyone can see', ['Your name, photo, role, city, rate, what you write about yourself, your skills, work samples, jobs you post, and your average stars.', 'Please do not put a phone number or home address in these.']],
      ['What only the two of you can see', ['When you send an offer or apply for a job, the other person sees the phone number or email you typed, the date, the price and your message.', 'Chat messages, photos and voice messages are for the two people in that booking. Creators Ghar opens a chat only to check a report, to fix a problem you ask us about, or if the law requires it.']],
      ['What we keep', ['Your email address and password, for logging in. The password is stored scrambled, so we cannot read it.', 'Your profile, jobs, bookings, messages, ratings, reports, and anything you send through the contact page.', 'We email you when there is a new offer, answer or message you have not seen. You can turn this off in your dashboard.', 'Your browser remembers your login, your language, and whether you see the house in 3D or as pictures.']],
      ['Services we use', ['Supabase stores the data and sends the login emails. Vercel runs the website and counts visits without cookies. Google provides the fonts and delivers our emails, and YouTube plays the videos people add.', 'There are no ads, and we do not sell your details.']],
      ['Changing or deleting', ['You can change your profile and delete your jobs yourself. To delete your whole account, write to us from the email you signed up with.']],
    ],
  },
  terms: {
    title: 'Terms',
    intro: 'The rules for using Creators Ghar, in plain words.',
    parts: [
      ['What Creators Ghar does', ['We help creators and freelancers find each other. The deal is between the two of you, and we are not a part of it.', 'We do not check every person or promise how the work will turn out. Look at their work and stars, and talk first.']],
      ['Money', ['You agree on the price in the chat and pay each other directly. Creators Ghar does not hold money and does not take a fee today.', 'Be careful about paying the full price before you have seen any work.']],
      ['Your account', ['You must be at least 18, or have a parent’s permission. Use your real details and keep your password to yourself.']],
      ['Your work', ['Your work stays yours. Only upload work you made or are allowed to show. You let us show it on Creators Ghar while it is on your profile.', 'Agree in the chat who owns the finished work and where it can be used.']],
      ['Not allowed', ['Scams, fake profiles, fake ratings, threats, hate, sexual content, anything illegal, and using other people’s work as your own.', 'Report a person from the chat. We can remove content or close accounts that break these rules.']],
      ['Changes', ['We may change the site or these terms, and the date on this page shows the latest version. The laws of Nepal apply.']],
    ],
  },
  contact: {
    title: 'Contact us',
    intro: 'A question, a problem or an idea? Write to us and we will answer by email.',
    parts: [],
  },
};
export const INFO_DATE = '2026-12-29';
