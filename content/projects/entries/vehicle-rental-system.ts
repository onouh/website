import type { Project } from "../../types";

export const vehicleRentalSystem: Project = {
  slug: "vehicle-rental-system",
  name: "Vehicle Rental System",
  icon: "car",
  lang: "C++17 / SQLite",
  contribution:
    "I designed the reservation database and wrote the availability and pricing logic behind the customer and fleet management screens.",
  summary:
    "Full MVC rental management desktop app in C++17/Qt 6: SQLite persistence, SHA-256-hashed authentication with RBAC, reservation cost engine, and a dark-theme multi-view dashboard.",
  tags: [
    "MVC",
    "SQLite",
    "Qt 6",
    "Authentication",
  ],
  filters: ["software"],
  metrics: [
    { value: "3", label: "relational tables under FK constraints" },
    { value: "2", label: "roles under RBAC" },
    { value: "3", label: "reservation states, active, completed and cancelled" },
  ],
  repo: "https://github.com/onouh/Vehicle-Rental-System",
  bullets: [
    "Architected a complete MVC desktop application in C++17 with Qt 6, separating views (login, dashboard, forms), controllers (AuthManager, RentalManager), and models (singleton DatabaseManager, entities).",
    "Implemented SHA-256 password hashing and role-based access control (Admin/Customer) with prepared SQLite statements.",
    "Designed a three-table relational schema (Users, Vehicles, Reservations) with foreign-key constraints, automatic schema creation, and a singleton DatabaseManager exposing typed CRUD operations.",
    "Built the rental business logic: availability checks before booking, automatic rate × days cost calculation, and full reservation lifecycle tracking (active/completed/cancelled).",
  ],
};
