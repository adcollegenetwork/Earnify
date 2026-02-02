import { useState } from "react";
import { ContactContent } from "@/hooks/useWebsiteContent";
import { useBranding } from "@/hooks/useBranding";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  Phone, 
  Mail, 
  MapPin, 
  MessageCircle,
  Send,
  Facebook,
  Instagram,
  Youtube,
  Headphones,
} from "lucide-react";
import { toast } from "sonner";

interface ContactSectionProps {
  content: ContactContent;
}

export function ContactSection({ content }: ContactSectionProps) {
  const { data: branding } = useBranding();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate form submission
    await new Promise((resolve) => setTimeout(resolve, 1000));
    
    toast.success("Thank you! We'll get back to you soon.");
    setFormData({ name: "", email: "", phone: "", message: "" });
    setIsSubmitting(false);
  };

  const contactInfo = [
    { icon: Phone, label: "Phone", value: content.phone },
    { icon: Mail, label: "Email", value: content.email },
    { icon: MapPin, label: "Address", value: content.address },
  ].filter((item) => item.value);

  const socialLinks = [
    { icon: Facebook, url: content.social?.facebook, label: "Facebook" },
    { icon: Instagram, url: content.social?.instagram, label: "Instagram" },
    { icon: Youtube, url: content.social?.youtube, label: "YouTube" },
    { icon: MessageCircle, url: content.social?.telegram, label: "Telegram" },
  ].filter((item) => item.url);

  return (
    <section id="contact" className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 bg-[hsl(40,20%,97%)] border border-gray-200 rounded-full px-4 py-2 mb-4">
            <Headphones className="h-4 w-4 text-[hsl(213,94%,68%)]" />
            <span className="text-sm font-medium text-gray-600">24/7 Support</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">
            {content.title || "Get in"} <span className="text-[hsl(213,94%,68%)]">touch</span>
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            कोई सवाल है? हमसे संपर्क करें, हम आपकी मदद के लिए यहाँ हैं
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-6xl mx-auto">
          {/* Contact Form */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="bg-[hsl(40,20%,97%)] rounded-3xl p-8 border border-gray-100"
          >
            <h3 className="text-xl font-bold text-gray-900 mb-6">
              Send us a message
            </h3>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-gray-700">Name</Label>
                  <Input
                    id="name"
                    placeholder="Your name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="bg-white border-gray-200 focus:border-gray-400 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-gray-700">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="Your phone number"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="bg-white border-gray-200 focus:border-gray-400 rounded-xl"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-700">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Your email address"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="bg-white border-gray-200 focus:border-gray-400 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="message" className="text-gray-700">Message</Label>
                <Textarea
                  id="message"
                  placeholder="How can we help you?"
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  required
                  className="bg-white border-gray-200 focus:border-gray-400 rounded-xl"
                />
              </div>
              <Button 
                type="submit" 
                className="w-full bg-gray-900 hover:bg-gray-800 rounded-xl py-6" 
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  "Sending..."
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Send Message
                  </>
                )}
              </Button>
            </form>
          </motion.div>

          {/* Contact Info */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
            <div className="bg-[hsl(40,20%,97%)] rounded-3xl p-8 border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6">
                Contact Information
              </h3>
              <div className="space-y-5">
                {contactInfo.map((item, index) => (
                  <div key={index} className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center flex-shrink-0 shadow-sm">
                      <item.icon className="h-5 w-5 text-[hsl(213,94%,68%)]" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">{item.label}</p>
                      <p className="font-semibold text-gray-900">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* WhatsApp CTA */}
            {content.whatsapp && (
              <a
                href={`https://wa.me/${content.whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
              >
                <div className="bg-gradient-to-r from-[hsl(142,69%,45%)] to-[hsl(142,69%,40%)] rounded-3xl p-6 text-white hover:shadow-xl transition-all hover:scale-[1.02]">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center">
                      <MessageCircle className="h-7 w-7" />
                    </div>
                    <div>
                      <p className="font-bold text-lg">Chat on WhatsApp</p>
                      <p className="text-white/80 text-sm">Quick response guaranteed</p>
                    </div>
                  </div>
                </div>
              </a>
            )}

            {/* Social Links */}
            {socialLinks.length > 0 && (
              <div className="bg-[hsl(40,20%,97%)] rounded-3xl p-6 border border-gray-100">
                <h4 className="font-bold text-gray-900 mb-4">Follow Us</h4>
                <div className="flex gap-3">
                  {socialLinks.map((social, index) => (
                    <a
                      key={index}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-12 h-12 rounded-xl bg-white hover:bg-gray-50 flex items-center justify-center transition-colors shadow-sm border border-gray-100"
                      title={social.label}
                    >
                      <social.icon className="h-5 w-5 text-gray-700" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
