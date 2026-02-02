import { Link } from "react-router-dom";
import { useBranding } from "@/hooks/useBranding";
import { Building2 } from "lucide-react";

export function WebsiteFooter() {
  const { data: branding } = useBranding();
  const currentYear = new Date().getFullYear();

  const footerLinks = [
    {
      title: "Quick Links",
      links: [
        { label: "Home", href: "/website" },
        { label: "About Us", href: "#about" },
        { label: "Features", href: "#features" },
        { label: "Contact", href: "#contact" },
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

  return (
    <footer className="bg-foreground text-background py-16">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              {branding?.logoUrl ? (
                <img
                  src={branding.logoUrl}
                  alt={branding.businessName}
                  className="w-10 h-10 rounded-lg object-cover"
                />
              ) : (
                <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-primary-foreground" />
                </div>
              )}
              <span className="font-bold text-xl">
                {branding?.businessName || "Earnify"}
              </span>
            </div>
            <p className="text-background/70 text-sm leading-relaxed">
              {branding?.tagline || "घर बैठे digital products बेचकर लाखों कमाने का सबसे आसान तरीका"}
            </p>
          </div>

          {/* Links */}
          {footerLinks.map((section, index) => (
            <div key={index}>
              <h4 className="font-bold mb-4">{section.title}</h4>
              <ul className="space-y-2">
                {section.links.map((link, linkIndex) => (
                  <li key={linkIndex}>
                    {link.isRoute ? (
                      <Link
                        to={link.href}
                        className="text-background/70 hover:text-primary text-sm transition-colors"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        className="text-background/70 hover:text-primary text-sm transition-colors"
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

        {/* Bottom Bar */}
        <div className="border-t border-background/10 mt-12 pt-8 text-center">
          <p className="text-background/60 text-sm">
            © {currentYear} {branding?.businessName || "Earnify"}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
