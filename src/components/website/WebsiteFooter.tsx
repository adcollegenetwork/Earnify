import { Link } from "react-router-dom";
import { useBranding } from "@/hooks/useBranding";
import { useWebsiteContent } from "@/hooks/useWebsiteContent";
import { Building2, Facebook, Instagram, Youtube, Send, Phone, Mail, MapPin } from "lucide-react";

export function WebsiteFooter() {
  const { data: branding } = useBranding();
  const { data: content } = useWebsiteContent();
  const currentYear = new Date().getFullYear();
  const contact = content?.contact;

  const footerLinks = [
    {
      title: "Quick Links",
      links: [
        { label: "Home", href: "/website" },
        { label: "About Us", href: "#about" },
        { label: "Features", href: "#features" },
        { label: "FAQ", href: "#faq" },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Terms & Conditions", href: "#" },
        { label: "Privacy Policy", href: "#" },
        { label: "Refund Policy", href: "#" },
      ],
    },
    {
      title: "Account",
      links: [
        { label: "Login", href: "/auth", isRoute: true },
        { label: "Register", href: "/auth", isRoute: true },
        { label: "Dashboard", href: "/", isRoute: true },
      ],
    },
  ];

  const socialLinks = [
    { icon: Facebook, href: contact?.social?.facebook || "#", label: "Facebook" },
    { icon: Instagram, href: contact?.social?.instagram || "#", label: "Instagram" },
    { icon: Youtube, href: contact?.social?.youtube || "#", label: "YouTube" },
    { icon: Send, href: contact?.social?.telegram || "#", label: "Telegram" },
  ];

  return (
    <footer className="bg-gray-900 text-white">
      {/* Main Footer */}
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              {branding?.logoUrl ? (
                <img
                  src={branding.logoUrl}
                  alt={branding.businessName}
                  className="w-12 h-12 rounded-xl object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-gray-900" />
                </div>
              )}
              <span className="font-extrabold text-2xl">
                {branding?.businessName || "Earnify"}
              </span>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed mb-6 max-w-sm">
              {branding?.tagline || "घर बैठे digital products बेचकर लाखों कमाने का सबसे आसान तरीका। Join 500+ successful partners today!"}
            </p>
            
            {/* Contact Info */}
            <div className="space-y-3">
              {contact?.phone && (
                <a href={`tel:${contact.phone}`} className="flex items-center gap-3 text-gray-400 hover:text-white transition-colors text-sm">
                  <Phone className="h-4 w-4" />
                  {contact.phone}
                </a>
              )}
              {contact?.email && (
                <a href={`mailto:${contact.email}`} className="flex items-center gap-3 text-gray-400 hover:text-white transition-colors text-sm">
                  <Mail className="h-4 w-4" />
                  {contact.email}
                </a>
              )}
              {contact?.address && (
                <div className="flex items-start gap-3 text-gray-400 text-sm">
                  <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                  {contact.address}
                </div>
              )}
            </div>
          </div>

          {/* Links */}
          {footerLinks.map((section, index) => (
            <div key={index}>
              <h4 className="font-bold mb-4 text-white">{section.title}</h4>
              <ul className="space-y-3">
                {section.links.map((link, linkIndex) => (
                  <li key={linkIndex}>
                    {link.isRoute ? (
                      <Link
                        to={link.href}
                        className="text-gray-400 hover:text-white text-sm transition-colors"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        className="text-gray-400 hover:text-white text-sm transition-colors"
                      >
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-gray-800">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-gray-500 text-sm">
              © {currentYear} {branding?.businessName || "Earnify"}. All rights reserved.
            </p>
            
            {/* Social Links */}
            <div className="flex items-center gap-4">
              {socialLinks.map((social, index) => (
                <a
                  key={index}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-gray-800 hover:bg-gray-700 flex items-center justify-center text-gray-400 hover:text-white transition-all"
                  aria-label={social.label}
                >
                  <social.icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
