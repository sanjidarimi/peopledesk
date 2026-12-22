/* eslint-disable @typescript-eslint/no-explicit-any */
import logo from "@/assets/techzaa-logo.webp";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEmployees } from "@/hooks/useEmployees";
import { formatCurrency } from "@/lib/format";
import { format } from "date-fns";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { Download, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

export default function OfferLettersPage() {
  const { data: employees } = useEmployees();

  const [selectedId, setSelectedId] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const [letterType, setLetterType] = useState<string>("appointment");

  const letterRef = useRef<HTMLDivElement>(null);

  const selectedEmployee = employees?.find((e) => e.id === selectedId);

  const totalSalary = selectedEmployee?.salary || 0;

  /* ------------------------
     Salary Structure %
  -------------------------*/

  const [basicPercent, setBasicPercent] = useState("60");
  const [rentPercent, setRentPercent] = useState("30");
  const [medicalPercent, setMedicalPercent] = useState("10");
  const [incrementPercent, setIncrementPercent] = useState("10");

  /* ------------------------
     Present Salary
  -------------------------*/

  const presentBasic = (totalSalary * Number(basicPercent)) / 100;
  const presentHouseRent = (totalSalary * Number(rentPercent)) / 100;
  const presentMedical = (totalSalary * Number(medicalPercent)) / 100;

  const presentTotal = presentBasic + presentHouseRent + presentMedical;

  /* ------------------------
     Increment Salary
  -------------------------*/

  const newTotalSalary =
    totalSalary + (totalSalary * Number(incrementPercent)) / 100;

  const incrementBasic = (newTotalSalary * Number(basicPercent)) / 100;
  const incrementHouseRent = (newTotalSalary * Number(rentPercent)) / 100;
  const incrementMedical = (newTotalSalary * Number(medicalPercent)) / 100;

  const incrementTotal = incrementBasic + incrementHouseRent + incrementMedical;

  /* ------------------------
     PDF GENERATION
  -------------------------*/

  const generatePDF = async () => {
    if (!selectedEmployee || !letterRef.current) return;

    setGenerating(true);

    try {
      const canvas = await html2canvas(letterRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF("p", "mm", "a4");

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      const canvasHeightInPdf = (canvas.height * pdfWidth) / canvas.width;

      let heightLeft = canvasHeightInPdf;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, pdfWidth, canvasHeightInPdf);

      heightLeft -= pdfHeight;

      while (heightLeft > 0) {
        position = heightLeft - canvasHeightInPdf;

        pdf.addPage();

        pdf.addImage(imgData, "PNG", 0, position, pdfWidth, canvasHeightInPdf);

        heightLeft -= pdfHeight;
      }

      pdf.save(
        `${letterType}-letter-${selectedEmployee.full_name
          .toLowerCase()
          .replace(/\s+/g, "-")}.pdf`,
      );

      toast.success("PDF Generated Successfully");
    } catch (err: any) {
      toast.error("Failed to generate PDF");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <Tabs value={letterType} onValueChange={setLetterType}>
        <TabsList>
          <TabsTrigger value="appointment">Appointment Letter</TabsTrigger>
          <TabsTrigger value="confirmation">Confirmation Letter</TabsTrigger>
        </TabsList>

        <div className="grid gap-6 lg:grid-cols-3 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Configuration</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Select Employee</Label>

                <Select value={selectedId} onValueChange={setSelectedId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose employee..." />
                  </SelectTrigger>

                  <SelectContent>
                    {employees?.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {letterType === "confirmation" && (
                <div className="grid grid-cols-2 gap-4 border p-4 rounded-md bg-zinc-50">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">
                      Salary Structure (%)
                    </Label>

                    <Input
                      placeholder="Basic %"
                      value={basicPercent}
                      onChange={(e) => setBasicPercent(e.target.value)}
                    />

                    <Input
                      placeholder="House Rent %"
                      value={rentPercent}
                      onChange={(e) => setRentPercent(e.target.value)}
                    />

                    <Input
                      placeholder="Medical %"
                      value={medicalPercent}
                      onChange={(e) => setMedicalPercent(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">
                      Increment %
                    </Label>

                    <Input
                      placeholder="Increment %"
                      value={incrementPercent}
                      onChange={(e) => setIncrementPercent(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <Button
                onClick={generatePDF}
                className="w-full"
                disabled={!selectedId || generating}
              >
                {generating ? (
                  <Loader2 className="animate-spin mr-2" />
                ) : (
                  <Download className="mr-2" />
                )}
                Download PDF
              </Button>
            </CardContent>
          </Card>

          {selectedEmployee && (
            <div className="border shadow-2xl bg-zinc-200 overflow-auto max-h-[850px] col-span-2">
              <div
                ref={letterRef}
                style={{
                  width: "794px",
                  margin: "0 auto",
                  backgroundColor: "#ffffff",
                  padding: "80px 90px",
                  fontFamily: "'Times New Roman', Times, serif",
                  fontSize: "16px",
                  lineHeight: "1.7",
                  color: "#000",
                }}
              >
                {/* PAGE 1 */}

                <div style={{ minHeight: "1050px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-end",
                      borderBottom: "2px solid #000",
                      paddingBottom: "10px",
                      marginBottom: "40px",
                    }}
                  >
                    <img src={logo} alt="TechZaa" style={{ height: "70px" }} />

                    <div style={{ textAlign: "right", fontSize: "13px" }}>
                      <p style={{ fontWeight: "bold", margin: 0 }}>TechZaa</p>
                      <p style={{ margin: 0 }}>5420, Taragonj, Rangpur</p>
                      <p style={{ margin: 0 }}>www.techzaa.tech</p>
                    </div>
                  </div>

                  <h2
                    style={{
                      textAlign: "center",
                      fontWeight: "bold",
                      fontSize: "24px",
                      marginBottom: "40px",
                    }}
                  >
                    {letterType === "appointment"
                      ? "LETTER OF APPOINTMENT"
                      : "LETTER OF CONFIRMATION"}
                  </h2>

                  <p>
                    <strong>Date:</strong> {format(new Date(), "MMMM d, yyyy")}
                  </p>

                  <p style={{ marginTop: "20px" }}>
                    <strong>To,</strong>
                    <br />
                    <strong>{selectedEmployee.full_name}</strong>
                  </p>

                  <p>
                    <strong>Subject:</strong>{" "}
                    {letterType === "appointment"
                      ? "Appointment for the position of " +
                        selectedEmployee.role
                      : "Confirmation of Permanent Employment"}
                  </p>

                  <p style={{ marginTop: "30px" }}>
                    Dear {selectedEmployee.full_name},
                  </p>

                  {/* Appointment Letter */}
                  {letterType === "appointment" ? (
                    <div style={{ textAlign: "justify" }}>
                      <p>
                        Founded with a passion for innovation,{" "}
                        <strong>TechZaa</strong> is a leading technology company
                        dedicated to transforming businesses through
                        cutting-edge digital solutions. We are pleased to offer
                        you the position of{" "}
                        <strong>{selectedEmployee.role}</strong>.
                      </p>

                      <br />

                      <p>
                        Our team of expert developers, designers, and
                        strategists work collaboratively to deliver exceptional
                        results. We believe your skills will contribute
                        significantly to our mission.
                      </p>

                      <div
                        style={{
                          border: "1px solid #000",
                          padding: "20px",
                          margin: "25px 0",
                          backgroundColor: "#fcfcfc",
                        }}
                      >
                        <p style={{ margin: 0 }}>
                          <strong>Designation:</strong> {selectedEmployee.role}
                        </p>

                        <p style={{ margin: 0 }}>
                          <strong>Employee Type:</strong>{" "}
                          {selectedEmployee.employee_type}
                        </p>

                        <p style={{ margin: 0 }}>
                          <strong>Joining Date:</strong>{" "}
                          {format(
                            new Date(selectedEmployee.join_date),
                            "MMMM d, yyyy",
                          )}
                        </p>

                        <p style={{ margin: 0 }}>
                          <strong>Salary:</strong>{" "}
                          {formatCurrency(selectedEmployee.salary)} / month
                        </p>
                      </div>

                      <p>
                        Please refer to Annexure A for detailed service rules as
                        per the Bangladesh Labor Act.
                      </p>
                    </div>
                  ) : (
                    /* Confirmation Letter */

                    <div style={{ textAlign: "justify" }}>
                      <p>
                        We are pleased to confirm your employment with TechZaa
                        following the successful completion of your probationary
                        period. During this time, you have demonstrated
                        professionalism, dedication, and a strong commitment to
                        your responsibilities. <br /> Your performance
                        throughout the probation period has been satisfactory,
                        and we appreciate the effort and enthusiasm you have
                        shown in contributing to the goals and values of the
                        organization. <br /> We are confident that you will
                        continue to grow in your role and make valuable
                        contributions to the continued success of TechZaa.
                      </p>

                      <table
                        style={{
                          width: "100%",
                          borderCollapse: "collapse",
                          margin: "25px 0",
                        }}
                      >
                        <thead>
                          <tr style={{ background: "#f2f2f2" }}>
                            <th
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                                textAlign: "left",
                              }}
                            >
                              Component
                            </th>

                            <th
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                                textAlign: "right",
                              }}
                            >
                              Present Salary
                            </th>

                            <th
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                                textAlign: "right",
                              }}
                            >
                              New Salary
                            </th>
                          </tr>
                        </thead>

                        <tbody>
                          <tr>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                              }}
                            >
                              Basic Salary
                            </td>

                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                                textAlign: "right",
                              }}
                            >
                              {presentBasic.toFixed(0)}
                            </td>

                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                                textAlign: "right",
                              }}
                            >
                              {incrementBasic.toFixed(0)}
                            </td>
                          </tr>

                          <tr>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                              }}
                            >
                              House Rent
                            </td>

                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                                textAlign: "right",
                              }}
                            >
                              {presentHouseRent.toFixed(0)}
                            </td>

                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                                textAlign: "right",
                              }}
                            >
                              {incrementHouseRent.toFixed(0)}
                            </td>
                          </tr>

                          <tr>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                              }}
                            >
                              Medical Allowance
                            </td>

                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                                textAlign: "right",
                              }}
                            >
                              {presentMedical.toFixed(0)}
                            </td>

                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                                textAlign: "right",
                              }}
                            >
                              {incrementMedical.toFixed(0)}
                            </td>
                          </tr>

                          <tr style={{ fontWeight: "bold" }}>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                              }}
                            >
                              Total Gross
                            </td>

                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                                textAlign: "right",
                              }}
                            >
                              {presentTotal.toFixed(0)}
                            </td>

                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "10px",
                                textAlign: "right",
                              }}
                            >
                              {incrementTotal.toFixed(0)}
                            </td>
                          </tr>
                        </tbody>
                      </table>

                      <p>
                        This confirmation is effective immediately. All other
                        terms remain as per your original contract.
                      </p>
                    </div>
                  )}

                  <div style={{ marginTop: "60px" }}>
                    <p>Sincerely,</p>

                    <div style={{ marginTop: "16px" }}>
                      {/* <p style={{ margin: 0, fontWeight: "bold" }}>
                        Abumahid Islam
                      </p> */}

                      <p style={{ margin: 0 }}>Head of Human Resources</p>

                      <p style={{ margin: 0 }}>TechZaa</p>
                    </div>
                  </div>
                </div>
                {letterType === "appointment" && (
                  <div
                    style={{
                      paddingTop: "120px",
                      borderTop: "1px dashed #ccc",
                    }}
                  >
                    <h3
                      style={{
                        textAlign: "center",
                        fontWeight: "bold",
                        textDecoration: "underline",
                        marginBottom: "30px",
                        fontSize: "20px",
                      }}
                    >
                      ANNEXURE A: TERMS & CONDITIONS OF SERVICE
                    </h3>
                    <div style={{ fontSize: "16px", textAlign: "justify" }}>
                      <p>
                        <strong>1. Probation Period:</strong> 6 months as per
                        Section 4(8) of Bangladesh Labor Act 2006.
                      </p>
                      <p>
                        <strong>2. Working Hours:</strong> 9:00 AM to 6:00 PM,
                        Sunday to Thursday.
                      </p>
                      <p>
                        <strong>3. Remuneration:</strong> Paid monthly by the
                        7th via bank transfer.
                      </p>
                      <p>
                        <strong>4. Leave:</strong> Entitled to Annual, Sick (14
                        days), and Casual (10 days) leave.
                      </p>
                      <p>
                        <strong>5. Termination:</strong> 15 days notice during
                        probation; 60 days after confirmation.
                      </p>
                      <p>
                        <strong>6. Confidentiality:</strong> Non-disclosure of
                        IP and client data required.
                      </p>
                      <p>
                        <strong>7. Code of Conduct:</strong> Integrity standards
                        must be maintained.
                      </p>

                      <div style={{ marginTop: "100px" }}>
                        <p>
                          <strong>Acceptance:</strong> I accept the terms and
                          conditions.
                        </p>
                        <div
                          style={{
                            marginTop: "50px",
                            display: "flex",
                            justifyContent: "space-between",
                          }}
                        >
                          <p
                            style={{
                              borderTop: "1px solid #000",
                              width: "200px",
                              textAlign: "center",
                            }}
                          >
                            Candidate Signature
                          </p>
                          <p
                            style={{
                              borderTop: "1px solid #000",
                              width: "200px",
                              textAlign: "center",
                            }}
                          >
                            Date
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Tabs>
    </div>
  );
}
