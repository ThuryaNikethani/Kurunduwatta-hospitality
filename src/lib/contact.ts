// Contact form enquiries - validation shared by the form and the API.

export type Enquiry = {
  name: string;
  email: string;
  phone: string;
  arrival: string;
  guests: string;
  message: string;
  website: string; // honeypot - real guests never fill this in
};

// Returns an error message, or null when the enquiry is valid.
export function validateEnquiry(e: Enquiry): string | null {
  if (!e.name.trim()) return "Please enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.email)) return "Please enter a valid email address.";
  if (e.message.trim().length < 10) return "Please write a short message (10+ characters).";
  if (e.message.length > 3000) return "Please keep your message under 3,000 characters.";
  return null;
}
