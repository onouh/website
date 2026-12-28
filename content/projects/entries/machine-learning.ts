import type { Project } from "../../types";

export const machineLearning: Project = {
  slug: "machine-learning",
  name: "Machine Learning for Hotel Bookings",
  icon: "layers",
  lang: "Python / scikit-learn",
  contribution:
    "I built a benchmark that tests models on later bookings and a Streamlit workbench for comparing their predictions.",
  summary:
    "Models estimate nightly rates, flag likely cancellations and group similar bookings. The evaluation uses 79,330 City Hotel reservations in booking order.",
  tags: ["scikit-learn", "XGBoost", "Clustering", "Streamlit"],
  filters: ["ml"],
  metrics: [
    { value: "€17.62", label: "mean absolute error per night" },
    { value: "0.866", label: "cancellation ROC AUC" },
    { value: "2", label: "booking segments" },
  ],
  thumbnail: {
    src: "/projects/machine-learning.svg",
    caption:
      "On the same 15,707 held-out bookings, the ensemble reduced the average nightly rate error from €39.81 for the median baseline to €17.62.",
    background: "#eef3ff",
  },
  repo: "https://github.com/onouh/Machine-Learning",
  demo: {
    href: "https://city-hotel-ml-workbench.vercel.app",
    label: "Explore the demo workbench",
  },
  bullets: [
    "Reconstructed booking dates from arrival dates and lead times, then excluded stays that had yet to check out at each training cutoff.",
    "Evaluated rate and cancellation models on later bookings. The ensembles reached €17.62 mean absolute error per night and 0.866 ROC AUC for cancellations.",
    "Built a Streamlit workbench for comparing model reports and running individual or batch predictions with locally trained models.",
  ],
};
