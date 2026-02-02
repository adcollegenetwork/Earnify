import { motion } from "framer-motion";

const defaultLogos = [
  { name: "Google", icon: "🔷" },
  { name: "Microsoft", icon: "🟦" },
  { name: "Amazon", icon: "📦" },
  { name: "Meta", icon: "🔵" },
  { name: "Apple", icon: "🍎" },
  { name: "Netflix", icon: "🎬" },
  { name: "Spotify", icon: "🎵" },
  { name: "Adobe", icon: "🎨" },
  { name: "Salesforce", icon: "☁️" },
  { name: "Zoom", icon: "📹" },
];

export function PartnerLogosSection() {
  // Duplicate logos for infinite scroll effect
  const logos = [...defaultLogos, ...defaultLogos];

  return (
    <section className="py-12 bg-[hsl(40,20%,97%)] border-y border-gray-100 overflow-hidden">
      <div className="container mx-auto px-4 mb-8">
        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center text-sm font-medium text-gray-500 uppercase tracking-wider"
        >
          Trusted by partners working with
        </motion.p>
      </div>
      
      <div className="relative">
        {/* Gradient Overlays */}
        <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-[hsl(40,20%,97%)] to-transparent z-10" />
        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-[hsl(40,20%,97%)] to-transparent z-10" />
        
        {/* Scrolling Container */}
        <div className="flex animate-marquee hover:pause">
          {logos.map((logo, index) => (
            <div 
              key={`${logo.name}-${index}`}
              className="flex items-center gap-3 mx-8 shrink-0"
            >
              <span className="text-3xl grayscale hover:grayscale-0 transition-all duration-300 opacity-60 hover:opacity-100">
                {logo.icon}
              </span>
              <span className="text-lg font-semibold text-gray-400 hover:text-gray-600 transition-colors whitespace-nowrap">
                {logo.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
