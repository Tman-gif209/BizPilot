import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import logo from "../assets/logo.png";

export interface InvoiceData {
  invoiceNumber: string;
  customerName: string;
  amount: number;
  status: string;
  createdAt: string;

  subtotal?: number;
  vatAmount?: number;

  companyName?: string;
  companyEmail?: string;
  companyPhone?: string;
  companyAddress?: string;
  vatNumber?: string;
  logoUrl?: string;
}

function formatRand(amount: number) {
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: 2,
  }).format(amount);
}

async function getBase64Image(
  url: string
): Promise<string> {
  const response = await fetch(url);

  const blob =
    await response.blob();

  return new Promise(
    (resolve) => {
      const reader =
        new FileReader();

      reader.onloadend =
        () =>
          resolve(
            reader.result as string
          );

      reader.readAsDataURL(blob);
    }
  );
}

export async function generateInvoicePdf(
  invoice: InvoiceData
) {
  const doc = new jsPDF();

  try {
    if (invoice.logoUrl) {
      const image =
        await getBase64Image(
          invoice.logoUrl
        );

      doc.addImage(
        image,
        "PNG",
        14,
        10,
        22,
        22
      );
    } else {
      doc.addImage(
        logo,
        "PNG",
        14,
        10,
        22,
        22
      );
    }
  } catch (error) {
    console.error(
      "Logo load failed:",
      error
    );

    doc.addImage(
      logo,
      "PNG",
      14,
      10,
      22,
      22
    );
  }

  const BRAND_BLUE: [
    number,
    number,
    number
  ] = [37, 99, 235];

  const BRAND_DARK: [
    number,
    number,
    number
  ] = [15, 23, 42];

  const BRAND_GREY: [
    number,
    number,
    number
  ] = [100, 116, 139];

  /* COMPANY NAME */

  doc.setFontSize(22);
  doc.setTextColor(
    ...BRAND_DARK
  );

  doc.text(
    invoice.companyName ||
      "BizPilot",
    42,
    18
  );

  /* TAGLINE */

  doc.setFontSize(10);
  doc.setTextColor(
    ...BRAND_GREY
  );

  doc.text(
    "Business Operating System",
    42,
    24
  );

  /* TAX INVOICE TITLE */

  doc.setFontSize(20);
  doc.setTextColor(
    ...BRAND_DARK
  );

  doc.text(
    "TAX INVOICE",
    130,
    22
  );

  /* DIVIDER */

  doc.setDrawColor(
    ...BRAND_BLUE
  );

  doc.setLineWidth(0.5);

  doc.line(
    14,
    36,
    196,
    36
  );

  /* COMPANY DETAILS */

  doc.setFontSize(10);
  doc.setTextColor(
    ...BRAND_GREY
  );

  let y = 48;

  const addressLines =
    invoice.companyAddress?.split(
      "\n"
    ) || [];

  addressLines.forEach(
    (line: string) => {
      doc.text(
        line,
        14,
        y
      );

      y += 6;
    }
  );

  if (invoice.companyEmail) {
    doc.text(
      `Email: ${invoice.companyEmail}`,
      14,
      y
    );

    y += 6;
  }

  if (invoice.companyPhone) {
    doc.text(
      `Phone: ${invoice.companyPhone}`,
      14,
      y
    );

    y += 6;
  }

  if (invoice.vatNumber) {
    doc.text(
      `VAT Number: ${invoice.vatNumber}`,
      14,
      y
    );

    y += 10;
  }

  /* INVOICE INFO */

  doc.setTextColor(
    ...BRAND_DARK
  );

  doc.setFontSize(11);

  doc.text(
    `Invoice #: ${invoice.invoiceNumber}`,
    14,
    y + 10
  );

  doc.text(
    `Customer: ${invoice.customerName}`,
    14,
    y + 20
  );

  doc.text(
    `Date: ${new Date(
      invoice.createdAt
    ).toLocaleDateString()}`,
    14,
    y + 30
  );

  if (
    invoice.status === "Paid"
  ) {
    doc.setTextColor(
      22,
      163,
      74
    );
  } else if (
    invoice.status ===
    "Overdue"
  ) {
    doc.setTextColor(
      220,
      38,
      38
    );
  } else if (
    invoice.status ===
    "Draft"
  ) {
    doc.setTextColor(
      217,
      119,
      6
    );
  } else {
    doc.setTextColor(
      ...BRAND_BLUE
    );
  }

  doc.setFontSize(13);

  doc.text(
    invoice.status.toUpperCase(),
    140,
    y + 20
  );

  /* TABLE */

  autoTable(doc, {
    startY: y + 45,

    head: [
      [
        "Description",
        "Value",
      ],
    ],

    body: [
      [
        "Customer",
        invoice.customerName,
      ],
      [
        "Status",
        invoice.status,
      ],
      [
        "Subtotal",
        formatRand(
          invoice.subtotal || 0
        ),
      ],
      [
        "VAT (15%)",
        formatRand(
          invoice.vatAmount || 0
        ),
      ],
      [
        "Total",
        formatRand(
          invoice.amount
        ),
      ],
    ],

    theme: "grid",

    headStyles: {
      fillColor:
        BRAND_BLUE,
      textColor: [
        255,
        255,
        255,
      ],
      fontStyle: "bold",
    },

    styles: {
      fontSize: 10,
      cellPadding: 4,
    },

    alternateRowStyles: {
      fillColor: [
        245,
        247,
        250,
      ],
    },
  });

  /* FOOTER */

  const pageHeight =
    doc.internal.pageSize.getHeight();

  doc.setFontSize(9);

  doc.setTextColor(
    ...BRAND_GREY
  );

  doc.text(
    "Generated by BizPilot",
    14,
    pageHeight - 12
  );

  doc.save(
    `Invoice-${invoice.invoiceNumber}.pdf`
  );
}