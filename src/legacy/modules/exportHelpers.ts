import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { $id, showToast } from './coreAndAuth';

// =========================================================================
// 13. UNIVERSAL DOCUMENT EXPORT HELPERS (WORD, PDF, PNG, JPG)
// =========================================================================
export function exportElementToWordDoc(elementId: string, filename: string, isLandscape = false): void {
  const el = $id(elementId);
  if (!el) return;
  const isForm3 = elementId === 'form3PrintArea';
  const pageSize = isLandscape ? '297mm 210mm' : '210mm 297mm';
  const pageMargin = isForm3 ? '15mm 22mm' : '12mm 14mm';
  const baseFontSize = isForm3 ? '15pt' : '14pt';

  const htmlContent = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8">
      <style>
        @page { size: ${pageSize}; margin: ${pageMargin}; }
        body { font-family: 'TH Sarabun New', 'Sarabun', sans-serif; font-size: ${baseFontSize}; line-height: 1.48; color: #000000; }
        table { border-collapse: collapse; }
        .form3-pdf-container { width: 166mm; max-width: 166mm; }
        .form3-pdf-table { width: 166mm; border-collapse: collapse; table-layout: fixed; margin-bottom: 4px; }
        .form3-pdf-table td { padding: 0 0 2px 0; vertical-align: bottom; line-height: 1.48; }
        .form3-pdf-label { white-space: nowrap; }
        .form3-pdf-dots-center { border-bottom: 1pt dotted #000000; text-align: center; padding: 1px 4px 2px 4px; }
        .form3-pdf-dots-left { border-bottom: 1pt dotted #000000; text-align: left; padding: 1px 6px 2px 8px; }
        .memo-dots-center, .memo-dots-left { border-bottom: 1px dotted #000000; }
        .form4-grid-table th, .form4-grid-table td { border: 1px solid #000000; padding: 4px; }
      </style>
    </head>
    <body>${el.innerHTML}</body>
    </html>
  `;
  const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`ส่งออกไฟล์ Word "${filename}" เรียบร้อยแล้ว`, 'success');
}

export async function exportElementToPdfFile(elementId: string, filename: string, isLandscape = false): Promise<void> {
  const el = $id(elementId);
  if (!el) {
    showToast('ไม่พบเอกสารสำหรับส่งออก PDF ค่ะ', 'warning');
    return;
  }
  const prevTransform = el.style.transform;
  el.style.transform = 'scale(1)';
  showToast('กำลังสร้างไฟล์ PDF ความละเอียดสูง...', 'info');

  try {
    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
    });
    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const pdf = new jsPDF({
      orientation: isLandscape ? 'landscape' : 'portrait',
      unit: 'mm',
      format: 'a4',
    });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const imgH = (canvas.height * pageW) / canvas.width;
    pdf.addImage(imgData, 'JPEG', 0, 0, pageW, Math.min(pageH, imgH));
    pdf.save(filename);
    showToast(`ดาวน์โหลด PDF "${filename}" สำเร็จแล้ว`, 'success');
  } catch (err) {
    console.error('exportElementToPdfFile error:', err);
    showToast('เกิดข้อผิดพลาดในการสร้าง PDF กรุณาใช้ปุ่มสั่งพิมพ์ A4 แทนได้ค่ะ', 'error');
  } finally {
    el.style.transform = prevTransform;
  }
}

export async function exportElementToImageFile(
  elementId: string,
  filename: string,
  format: 'png' | 'jpeg' = 'png'
): Promise<void> {
  const el = $id(elementId);
  if (!el) {
    showToast('ไม่สามารถสร้างรูปภาพได้ในขณะนี้', 'error');
    return;
  }
  const prevTransform = el.style.transform;
  el.style.transform = 'scale(1)';
  showToast('กำลังสร้างไฟล์รูปภาพ...', 'info');

  try {
    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
    });
    const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const dataUrl = canvas.toDataURL(mime, 0.95);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast(`ดาวน์โหลดรูปภาพ "${filename}" เรียบร้อยแล้ว`, 'success');
  } catch (err) {
    console.error('exportElementToImageFile error:', err);
    showToast('เกิดข้อผิดพลาดในการบันทึกรูปภาพค่ะ', 'error');
  } finally {
    el.style.transform = prevTransform;
  }
}
