import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calculator, IndianRupee, TrendingUp, Percent } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface Course {
  id: string;
  name: string;
  price: number;
  sale_price: number | null;
  commission_type: string | null;
  commission_value: number | null;
}

export function CommissionCalculator() {
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);

  const { data: courses = [], isLoading } = useQuery({
    queryKey: ["courses-for-calculator"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("id, name, price, sale_price, commission_type, commission_value")
        .eq("is_active", true)
        .order("name");

      if (error) throw error;
      return data as Course[];
    },
  });

  const course = courses.find((c) => c.id === selectedCourse);
  
  const calculateCommission = () => {
    if (!course) return { salePrice: 0, commission: 0, totalEarnings: 0 };
    
    const salePrice = course.sale_price || course.price;
    let commissionPerUnit = 0;
    
    if (course.commission_type === "percentage") {
      commissionPerUnit = (salePrice * (course.commission_value || 0)) / 100;
    } else if (course.commission_type === "fixed") {
      commissionPerUnit = course.commission_value || 0;
    }
    
    return {
      salePrice,
      commission: commissionPerUnit,
      totalEarnings: commissionPerUnit * quantity,
    };
  };

  const { salePrice, commission, totalEarnings } = calculateCommission();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Calculator className="h-5 w-5 text-primary" />
            Commission Calculator
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Calculator className="h-5 w-5 text-primary" />
          Commission Calculator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Course Selection */}
        <div className="space-y-2">
          <Label htmlFor="course">Select Product</Label>
          <Select value={selectedCourse} onValueChange={setSelectedCourse}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a product" />
            </SelectTrigger>
            <SelectContent>
              {courses.map((course) => (
                <SelectItem key={course.id} value={course.id}>
                  {course.name} - {formatCurrency(course.sale_price || course.price)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Quantity */}
        <div className="space-y-2">
          <Label htmlFor="quantity">Number of Sales</Label>
          <Input
            id="quantity"
            type="number"
            min={1}
            max={1000}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
            className="w-full"
          />
        </div>

        {/* Results */}
        {selectedCourse && (
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="bg-muted/50 rounded-lg p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
                <IndianRupee className="h-3.5 w-3.5" />
                <span className="text-xs">Sale Price</span>
              </div>
              <p className="text-sm font-semibold">{formatCurrency(salePrice)}</p>
            </div>
            <div className="bg-primary/10 rounded-lg p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-primary mb-1">
                <Percent className="h-3.5 w-3.5" />
                <span className="text-xs">Per Sale</span>
              </div>
              <p className="text-sm font-semibold text-primary">{formatCurrency(commission)}</p>
            </div>
            <div className="bg-success/10 rounded-lg p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-success mb-1">
                <TrendingUp className="h-3.5 w-3.5" />
                <span className="text-xs">Total</span>
              </div>
              <p className="text-sm font-semibold text-success">{formatCurrency(totalEarnings)}</p>
            </div>
          </div>
        )}

        {!selectedCourse && (
          <div className="text-center py-6 text-muted-foreground">
            <Calculator className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Select a product to calculate your potential earnings</p>
          </div>
        )}

        {/* Commission Info */}
        {course && (
          <p className="text-xs text-muted-foreground text-center">
            Commission: {course.commission_value || 0}
            {course.commission_type === "percentage" ? "%" : " (Fixed)"} per sale
          </p>
        )}
      </CardContent>
    </Card>
  );
}
