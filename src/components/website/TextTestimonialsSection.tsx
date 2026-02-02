import { motion } from "framer-motion";
import { Quote, Star } from "lucide-react";

const testimonials = [
  {
    quote: "This platform completely changed my life. I went from struggling to earning ₹1.5L per month in just 6 months!",
    name: "Rahul Sharma",
    role: "Top Earner",
    earnings: "₹1.5L/month",
    avatar: "RS",
    color: "partner-card-pink",
  },
  {
    quote: "Best decision I ever made joining this platform. The support team is amazing and products sell themselves.",
    name: "Priya Patel",
    role: "Rising Star",
    earnings: "₹80K/month",
    avatar: "PP",
    color: "partner-card-green",
  },
  {
    quote: "As a housewife, I never thought I could earn this much. Now I contribute equally to my family income!",
    name: "Anita Gupta",
    role: "Partner since 2024",
    earnings: "₹65K/month",
    avatar: "AG",
    color: "partner-card-yellow",
  },
  {
    quote: "The training and resources provided are world-class. Started earning from my first week itself!",
    name: "Vikram Singh",
    role: "New Joiner",
    earnings: "₹40K/month",
    avatar: "VS",
    color: "partner-card-blue",
  },
  {
    quote: "Flexible hours, great income, and no boss. This is the freedom I always wanted!",
    name: "Sneha Reddy",
    role: "Full-time Partner",
    earnings: "₹1.2L/month",
    avatar: "SR",
    color: "partner-card-purple",
  },
  {
    quote: "From college student to earning 6 figures monthly. My parents can't believe it!",
    name: "Arjun Kumar",
    role: "Student Partner",
    earnings: "₹55K/month",
    avatar: "AK",
    color: "partner-card-orange",
  },
];

export function TextTestimonialsSection() {
  return (
    <section className="py-20 bg-white overflow-hidden">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">
            Don't just take our <span className="text-[hsl(340,82%,71%)]">word</span> for it
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            सुनिए हमारे successful partners से सीधे उनकी कहानियां
          </p>
        </motion.div>

        {/* Testimonial Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className={`${testimonial.color} rounded-2xl p-6 border-2 transition-all hover:shadow-lg`}
            >
              {/* Quote Icon */}
              <Quote className="h-8 w-8 text-gray-400 mb-4" />
              
              {/* Quote Text */}
              <p className="text-gray-700 mb-6 leading-relaxed">
                "{testimonial.quote}"
              </p>
              
              {/* Author */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center text-white font-bold text-sm">
                  {testimonial.avatar}
                </div>
                <div className="flex-1">
                  <p className="font-bold text-gray-900">{testimonial.name}</p>
                  <p className="text-sm text-gray-500">{testimonial.role}</p>
                </div>
                <div className="text-right">
                  <div className="flex gap-0.5 justify-end mb-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-3 w-3 fill-[hsl(48,96%,53%)] text-[hsl(48,96%,53%)]" />
                    ))}
                  </div>
                  <p className="text-sm font-bold text-[hsl(142,69%,58%)]">{testimonial.earnings}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
