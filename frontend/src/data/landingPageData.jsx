import { FolderLock, Users, Search } from "lucide-react";

export const productFeatures = [
  {
    icon: FolderLock,
    title: "Private workspaces",
    description: "Keep each organization’s files separate.",
  },
  {
    icon: Users,
    title: "Team sharing",
    description: "Upload once for everyone in your team.",
  },
  {
    icon: Search,
    title: "Quick search",
    description: "Find files by name or extension.",
  },
];

export const sampleFiles = [
  { name: "Project brief.pdf", size: "2.4 MB", mine: true },
  { name: "Brand guidelines.docx", size: "815 KB", mine: false },
  { name: "Launch timeline.pdf", size: "1.2 MB", mine: false },
  { name: "Team photo.jpg", size: "3.7 MB", mine: true },
];

export const pricingPlans = [
  {
    id: "free",
    name: "Free",
    blurb: "For small teams getting started.",
    price: 0,
    priceLabel: "$0",
    period: "per org / month",
    features: [
      "1 organization workspace",
      "Up to 5 active members",
      "5 GB pooled storage",
      "Standard upload & download",
      "Email support (best effort)",
    ],
    cta: "Start on Free",
    highlighted: false,
  },
  {
    id: "team",
    name: "Team",
    blurb: "For growing teams sharing files daily.",
    price: 10,
    priceLabel: "$10",
    period: "per org / month",
    features: [
      "Everything in Free",
      "Up to 25 members",
      "250 GB pooled storage",
      "Priority upload pipelines",
      "Audit-friendly activity exports",
      "Chat support within 1 business day",
    ],
    cta: "Choose Team",
    highlighted: true,
  },
  {
    id: "business",
    name: "Business",
    blurb: "For larger organizations.",
    price: 20,
    priceLabel: "$20",
    period: "per org / month",
    features: [
      "Everything in Team",
      "Unlimited members",
      "1 TB storage + expansion packs",
      "Dedicated success manager",
      "Custom data retention windows",
      "Uptime-backed SLA (99.9%)",
    ],
    cta: "Choose Business",
    highlighted: false,
  },
];
