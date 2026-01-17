import { motion } from "framer-motion";
import { FileText, Image, FileType } from "lucide-react";

const iconMap: any = {
  "PDF to Word": <FileText size={40} />,
  "Word to PDF": <FileType size={40} />,
  "Image to PDF": <Image size={40} />
};

export default function ConvertCard({ title }: { title: string }) {
  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.97 }}
      className="convert-card"
    >
      <div className="icon">{iconMap[title]}</div>
      <h3>{title}</h3>
    </motion.div>
  );
}
