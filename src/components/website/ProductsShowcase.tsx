import { motion } from "framer-motion";
import { 
  BookOpen, 
  Video, 
  FileText, 
  Palette, 
  Code, 
  Music, 
  Camera,
  Briefcase 
} from "lucide-react";

const products = [
  { 
    icon: BookOpen, 
    title: "Courses", 
    description: "Online courses & training",
    color: "bg-[hsl(213,94%,68%)]" 
  },
  { 
    icon: Video, 
    title: "Video Content", 
    description: "Video tutorials & webinars",
    color: "bg-[hsl(340,82%,71%)]" 
  },
  { 
    icon: FileText, 
    title: "eBooks & PDFs", 
    description: "Digital guides & documents",
    color: "bg-[hsl(142,69%,58%)]" 
  },
  { 
    icon: Palette, 
    title: "Design Templates", 
    description: "Graphics & templates",
    color: "bg-[hsl(270,76%,70%)]" 
  },
  { 
    icon: Code, 
    title: "Software Tools", 
    description: "SaaS & software products",
    color: "bg-[hsl(25,95%,63%)]" 
  },
  { 
    icon: Music, 
    title: "Audio Content", 
    description: "Music, podcasts & sound",
    color: "bg-[hsl(48,96%,53%)]" 
  },
  { 
    icon: Camera, 
    title: "Photography", 
    description: "Stock photos & presets",
    color: "bg-[hsl(340,82%,71%)]" 
  },
  { 
    icon: Briefcase, 
    title: "Services", 
    description: "Consulting & freelance",
    color: "bg-[hsl(213,94%,68%)]" 
  },
];

export function ProductsShowcase() {
  return (
    <section className="py-20 bg-[hsl(40,20%,97%)]">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">
            Products you can <span className="text-[hsl(340,82%,71%)]">sell</span>
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Digital products की विस्तृत range में से चुनें और बेचना शुरू करें
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          {products.map((product, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ y: -5, scale: 1.02 }}
              className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg hover:border-gray-200 transition-all cursor-pointer group"
            >
              <div className={`w-14 h-14 ${product.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                <product.icon className="w-7 h-7 text-white" />
              </div>
              <h3 className="font-bold text-gray-900 mb-1 text-lg">
                {product.title}
              </h3>
              <p className="text-gray-500 text-sm">
                {product.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
