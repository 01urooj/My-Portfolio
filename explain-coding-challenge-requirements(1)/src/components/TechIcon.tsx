import { DatabaseZap, Globe, MonitorSmartphone, ShieldCheck } from "lucide-react";
import { techLogos } from "../assets/techLogos";

const conceptIcons = {
  "Responsive Design": MonitorSmartphone,
  "Responsive UI": MonitorSmartphone,
  "REST APIs": Globe,
  Authentication: ShieldCheck,
  "Database Design": DatabaseZap,
};

export default function TechIcon({ name, size = "sm" }: { name: string; size?: "sm" | "lg" }) {
  const logo = techLogos[name];
  if (logo) return <span className={`tech-icon logo ${size}`} dangerouslySetInnerHTML={{ __html: logo }} />;
  const Icon = conceptIcons[name as keyof typeof conceptIcons];
  return <span className={`tech-icon concept ${size}`}>{Icon ? <Icon size={size === "lg" ? 20 : 14} strokeWidth={2} /> : name.slice(0, 2)}</span>;
}
