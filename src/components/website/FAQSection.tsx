import { FAQContent } from "@/hooks/useWebsiteContent";
import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { HelpCircle } from "lucide-react";

interface FAQSectionProps {
  content: FAQContent;
}

const defaultFAQs = [
  { question: "क्या joining के लिए कोई fee लगती है?", answer: "नहीं! हमारा platform 100% FREE है। आप बिना किसी investment के शुरू कर सकते हैं।" },
  { question: "Payment कब और कैसे मिलता है?", answer: "हम weekly basis पर direct bank transfer करते हैं। Minimum payout ₹500 है।" },
  { question: "क्या मुझे कोई experience चाहिए?", answer: "बिल्कुल नहीं! हम complete training और support provide करते हैं। कोई भी शुरू कर सकता है।" },
  { question: "कितना commission मिलता है?", answer: "Product के हिसाब से 30% से 50% तक commission मिलता है। Top performers को extra bonuses भी मिलते हैं।" },
  { question: "क्या यह full-time job की तरह है?", answer: "आप अपने हिसाब से काम कर सकते हैं - part-time या full-time। कोई fixed hours नहीं हैं।" },
];

export function FAQSection({ content }: FAQSectionProps) {
  const faqs = content.items?.length > 0 ? content.items : defaultFAQs;

  return (
    <section id="faq" className="py-20 bg-[hsl(40,20%,97%)]">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 bg-white border border-gray-200 rounded-full px-4 py-2 mb-4 shadow-sm">
            <HelpCircle className="h-4 w-4 text-[hsl(270,76%,70%)]" />
            <span className="text-sm font-medium text-gray-600">Got Questions?</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">
            Frequently Asked <span className="text-[hsl(270,76%,70%)]">Questions</span>
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            आपके सवालों के जवाब यहाँ मिलेंगे
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-3xl mx-auto"
        >
          <Accordion type="single" collapsible className="w-full space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem
                key={index}
                value={`faq-${index}`}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm px-6 hover:shadow-md transition-shadow"
              >
                <AccordionTrigger className="text-left font-semibold text-gray-900 hover:text-[hsl(270,76%,70%)] py-5 text-base">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-gray-600 pb-5 leading-relaxed">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
    </section>
  );
}
