import { profile } from "@/content/profile";

export function validateContact(name: string, email: string, message: string) {
  const errors: { name?: string; email?: string; message?: string } = {};
  if (!name.trim()) errors.name = "Please enter your name.";
  else if (name.trim().length > 120) errors.name = "Name is too long (max 120).";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    errors.email = "Please enter a valid email.";
  else if (email.trim().length > 200) errors.email = "Email is too long (max 200).";
  if (message.trim().length < 10)
    errors.message = "Please write a message of at least 10 characters.";
  else if (message.trim().length > 5000) errors.message = "Message is too long (max 5000).";
  return errors;
}

export function contactSubject(name: string) {
  // The inbox forwarding rule matches this prefix and the Resend sender.
  return `[onouh.vercel.app] Site contact from ${name.trim()}`;
}

export function mailtoHref(name: string, email: string, message: string) {
  const subject = contactSubject(name);
  const body = `${message}\n\n— ${name} <${email}>`;
  return `mailto:${profile.email}?cc=${encodeURIComponent(profile.secondaryEmail)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
