/** Mirrors callcastlecare.com/faq, with the arrival windows as booked today. */
export const faqs = [
  {
    answer:
      "Pick your services, address, date and a 2-hour arrival window. We ask the few service details we need for an exact price, then you check out.",
    question: "How does booking work?",
  },
  {
    answer:
      "Lawn care and window washing take a $50 deposit to hold your window. Pay the rest up front, by invoice, or after the visit. Laundry-only bookings are paid up front.",
    question: "Why is there a deposit?",
  },
  {
    answer:
      "Every visit gets a 2-hour arrival window, from 6am to 6pm Central. Your pro arrives in that window, does the job, and sends before and after photos when it's done.",
    question: "When will my pro arrive?",
  },
  {
    answer: "We pick it up, wash and fold it, and bring it back the same day.",
    question: "How does same-day wash & fold work?",
  },
  {
    answer:
      "Lawn care asks grass height. Laundry asks whether bedding is included. Window washing asks stories, pane count, screens and optional photos.",
    question: "What details do you need?",
  },
  {
    answer:
      "We serve Arkansas today, starting with Central Arkansas, and add cities as the crew grows. Ask for your city from Get help.",
    question: "Where is CastleCare available?",
  },
  {
    answer:
      "Yes. Monthly plans bundle two or three services on a set schedule, and you can manage or cancel a plan from Account.",
    question: "Can I set up recurring service?",
  },
] as const;

/** The Central Arkansas cities on callcastlecare.com/service-areas. */
export const serviceCities = [
  "Little Rock",
  "North Little Rock",
  "Conway",
  "Benton",
  "Bryant",
  "Maumelle",
  "Cabot",
  "Jacksonville",
  "Sherwood",
  "Searcy",
] as const;
