import { motion } from "framer-motion";
import { Users, IndianRupee, ShoppingBag, Star } from "lucide-react";

const stats = [
  {
    value: "500+",
    label: "Active Partners",
    icon: Users,
    color: "text-[hsl(213,94%,68%)]",
    bgColor: "bg-[hsl(213,94%,68%,0.1)]",
  },
  {
    value: "₹1Cr+",
    label: "Paid to Partners",
    icon: IndianRupee,
    color: "text-[hsl(142,69%,58%)]",
    bgColor: "bg-[hsl(142,69%,58%,0.1)]",
  },
  {
    value: "10,000+",
    label: "Orders Completed",
    icon: ShoppingBag,
    color: "text-[hsl(25,95%,63%)]",
    bgColor: "bg-[hsl(25,95%,63%,0.1)]",
  },
  {
    value: "4.9★",
    label: "Partner Rating",
    icon: Star,
    color: "text-[hsl(48,96%,53%)]",
    bgColor: "bg-[hsl(48,96%,53%,0.1)]",
  },
];

export function StatsSection() {
  return (
    <section className="py-16 bg-white">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="text-center"
            >
              <div className={`inline-flex items-center justify-center w-16 h-16 ${stat.bgColor} rounded-2xl mb-4`}>
                <stat.icon className={`w-8 h-8 ${stat.color}`} />
              </div>
              <h3 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-1">
                {stat.value}
              </h3>
              <p className="text-gray-500 font-medium text-sm">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
