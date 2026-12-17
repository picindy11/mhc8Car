export const modalsCoreHtml = `
    <!-- A. APPROVAL & VEHICLE/DRIVER DISPATCH MODAL -->
    <div id="approvalDispatchModal" class="fixed inset-0 z-50 hidden bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            <div class="bg-gradient-to-r from-emerald-700 to-moph-600 px-5 py-3.5 flex items-center justify-between text-white shrink-0">
                <div class="flex items-center gap-2.5">
                    <div class="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                        <i class="fa-solid fa-stamp text-lg text-amber-200"></i>
                    </div>
                    <div>
                        <h3 class="font-heading font-bold text-base">จัดรถ &amp; พิจารณาอนุมัติ (ระบบ 2 ขั้นตอน)</h3>
                        <p class="text-[11px] text-emerald-100">ขั้นที่ 1: หัวหน้างานจัดรถ/คนขับ → ส่ง ผอ. อนุมัติ (หรืออนุมัติทันทีหากได้รับมอบอำนาจ)</p>
                    </div>
                </div>
                <button type="button" onclick="closeModal('approvalDispatchModal')" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>

            <div class="p-5 overflow-y-auto space-y-4">
                <input type="hidden" id="appModalBookingId" value="">
                <div id="appModalSummaryBox" class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs sm:text-sm space-y-1.5"></div>

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">
                        1. จัดรถยนต์ราชการ (เลือกคันที่จะใช้เดินทาง) <span class="text-rose-500">*</span>
                    </label>
                    <select id="appModalVehicleSelect" onchange="checkApprovalModalLiveConflict(true)" class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white font-semibold focus:ring-2 focus:ring-moph-500 outline-none">
                        <option value="รถตู้ 1 นง 8148 กรุงเทพมหานคร">รถตู้ 1 นง 8148 กรุงเทพมหานคร</option>
                        <option value="รถกระบะ 4กษ 7359 กรุงเทพมหานคร">รถกระบะ 4กษ 7359 กรุงเทพมหานคร</option>
                    </select>
                </div>

                <div class="bg-indigo-50/60 border border-indigo-200 rounded-2xl p-3.5 space-y-2.5">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <label class="block text-xs font-bold text-indigo-950">
                            2. จัดพนักงานขับรถ (เลือกเอง หรือ สุ่มอัตโนมัติแบบเฉลี่ยรอบ) <span class="text-rose-500">*</span>
                        </label>
                        <button type="button" onclick="runBalancedDriverRandomizerInModal()"
                            class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-heading font-semibold shadow-sm transition flex items-center gap-1.5">
                            <i class="fa-solid fa-shuffle"></i> สุ่มชื่อคนขับ (เฉลี่ยรอบเท่าๆ กัน)
                        </button>
                    </div>

                    <select id="appModalDriverSelect" onchange="clearRandomizerHint(); checkApprovalModalLiveConflict(true);" class="w-full rounded-xl border border-indigo-200 px-3 py-2.5 text-sm bg-white font-semibold focus:ring-2 focus:ring-indigo-500 outline-none"></select>

                    <div id="appModalDriverBalanceStats" class="grid grid-cols-3 gap-2 text-[11px]"></div>
                    <div id="appModalRandomResultBanner" class="hidden bg-white border border-indigo-200 rounded-xl p-2.5 text-xs text-indigo-900 leading-relaxed"></div>
                </div>

                <div id="appModalConflictWarningBox" class="hidden bg-rose-50 border-2 border-rose-400 rounded-xl p-3.5 text-xs text-rose-900 space-y-2">
                    <div class="font-heading font-bold text-rose-700 flex items-center gap-1.5 text-sm">
                        <i class="fa-solid fa-triangle-exclamation text-rose-600 animate-pulse"></i>
                        <span id="appModalConflictHeaderText">แจ้งเตือนผู้อนุมัติและผู้จัดรถ: พบรถหรือคนขับซ้ำในวันและเวลาเดียวกัน!</span>
                    </div>
                    <div id="appModalConflictDetails" class="space-y-1.5"></div>
                    <label class="flex items-start gap-2 pt-2 border-t border-rose-200 cursor-pointer font-semibold text-rose-800">
                        <input type="checkbox" id="appModalConfirmDuplicateChk" class="mt-0.5 w-4 h-4 rounded text-rose-600 focus:ring-rose-500">
                        <span>ยืนยันที่จะอนุมัติให้ใช้รถ/คนขับซ้ำในช่วงเวลานี้ (ใบงานในตารางปฏิทินจะขึ้นตัวแดงแจ้งเตือนซ้ำทันที)</span>
                    </label>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">3. ผู้มีสิทธิ์อนุญาต / สั่งใช้รถ</label>
                        <select id="appModalOfficialSelect" onchange="toggleAppModalActingVisibility()" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white font-medium">
                            <option value="นางสาวมัณฑิกา ประชากิจ">นางสาวมัณฑิกา ประชากิจ (นักวิชาการสาธารณสุขชำนาญการ)</option>
                            <option value="นางอรัญญา สมัครไทย">นางอรัญญา สมัครไทย (ผู้อำนวยการศูนย์สุขภาพจิตที่ 8)</option>
                        </select>
                    </div>
                    <div id="appModalActingBox" class="flex items-center">
                        <label class="inline-flex items-start gap-2 cursor-pointer text-xs text-slate-700 bg-moph-50 border border-moph-200 rounded-xl p-2.5 w-full">
                            <input type="checkbox" id="appModalActingChk" class="mt-0.5 w-4 h-4 rounded text-moph-600">
                            <span>ลงนาม <strong>"ปฏิบัติราชการแทนผู้อำนวยการศูนย์สุขภาพจิตที่ 8"</strong> ในช่องอนุญาตสั่งจ่ายรถ</span>
                        </label>
                    </div>
                </div>
                <div id="appModalRejectionReasonWrap" class="pt-1 border-t border-slate-100">
                    <label class="block text-xs font-bold text-slate-700 mb-1">หมายเหตุกรณีไม่อนุมัติ / คำแนะนำเพิ่มเติม (ถ้ามี)</label>
                    <input type="text" id="appModalRejectionReason" placeholder="เช่น รถไม่ว่างในช่วงเวลาดังกล่าว หรือให้ปรับแผนการเดินทาง"
                        class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-rose-400 outline-none">
                </div>
            </div>

            <div class="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <button type="button" id="appModalRejectBtn" onclick="rejectBookingFromModal()" class="px-3.5 py-2 rounded-xl border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 text-xs font-heading font-semibold transition flex items-center gap-1.5">
                    <i class="fa-solid fa-ban"></i> ไม่อนุมัติคำขอ
                </button>
                <div class="flex flex-wrap items-center gap-2 ml-auto">
                    <button type="button" onclick="closeModal('approvalDispatchModal')" class="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-600 text-xs font-medium">
                        ปิด
                    </button>
                    <button type="button" id="appModalForwardDirectorBtn" onclick="confirmDispatchToDirector()" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-heading font-semibold shadow-sm transition flex items-center gap-1.5">
                        <i class="fa-solid fa-paper-plane"></i> จัดรถ &amp; ส่ง ผอ. อนุมัติ
                    </button>
                    <button type="button" id="appModalApproveNowBtn" onclick="confirmApproveAndDispatch()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-heading font-semibold shadow-md transition flex items-center gap-1.5">
                        <i class="fa-solid fa-circle-check"></i> อนุมัติและสั่งจ่ายรถทันที
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- A2. VEHICLE MILEAGE, FUEL LOGBOOK & MONTHLY SUMMARY MODAL (A4 EXPORT) -->
    <div id="vehicleLogbookModal" class="fixed inset-0 z-50 hidden bg-slate-900/75 backdrop-blur-sm flex flex-col overflow-hidden">
        <div class="bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 no-print shrink-0">
            <div class="flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-xl bg-accent-600 flex items-center justify-center shrink-0">
                    <i class="fa-solid fa-gauge-high text-lg"></i>
                </div>
                <div>
                    <h3 class="font-heading font-bold text-sm sm:text-base">ระบบลงข้อมูลเลขไมล์รถ การเติมน้ำมัน & แบบฟอร์มเบิกจ่าย (แบบ บก. 06 / ทะเบียนคุมน้ำมัน)</h3>
                    <p class="text-[11px] text-slate-300">รองรับ แบบ บก. 06 รายการขออนุมัติจัดซื้อน้ำมันเชื้อเพลิง, ทะเบียนควบคุมการใช้น้ำมันเชื้อเพลิง และทะเบียนคุมจัดซื้อฯ (Word, PDF, PNG, JPG)</p>
                </div>
            </div>

            <div class="flex items-center gap-2 flex-wrap">
                <div class="inline-flex items-center bg-slate-800 border border-slate-700 rounded-xl p-1 text-xs">
                    <span class="px-2 text-slate-400 hidden sm:inline"><i class="fa-solid fa-magnifying-glass"></i> ซูม A4:</span>
                    <button type="button" onclick="setLogbookZoom('auto')" id="logZoomBtn_auto" class="px-2 py-1 rounded-lg bg-accent-600 text-white font-semibold transition">พอดีจอ</button>
                    <button type="button" onclick="setLogbookZoom(0.8)" id="logZoomBtn_0_8" class="px-2 py-1 rounded-lg text-slate-300 hover:bg-slate-700 transition">80%</button>
                    <button type="button" onclick="setLogbookZoom(1)" id="logZoomBtn_1" class="px-2 py-1 rounded-lg text-slate-300 hover:bg-slate-700 transition">100% (A4)</button>
                </div>

                <button type="button" onclick="exportLogbookToWord()" class="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-file-word"></i> Word (.doc)
                </button>
                <button type="button" onclick="exportLogbookToPDF()" class="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-file-pdf"></i> PDF
                </button>
                <button type="button" onclick="exportLogbookToImage('png')" class="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-file-image"></i> PNG
                </button>
                <button type="button" onclick="exportLogbookToImage('jpeg')" class="px-3 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-image"></i> JPG
                </button>
                <button type="button" onclick="printLogbookDirect()" class="px-3.5 py-2 bg-moph-600 hover:bg-moph-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-print"></i> สั่งพิมพ์ใบสรุป
                </button>
                <button type="button" onclick="closeModal('vehicleLogbookModal')" class="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition ml-1" title="ปิดหน้าต่าง">
                    <i class="fa-solid fa-xmark text-base"></i>
                </button>
            </div>
        </div>

        <div class="flex-1 flex flex-col lg:flex-row overflow-hidden">
            <div class="w-full lg:w-[450px] bg-white border-r border-slate-200 overflow-y-auto p-4 space-y-3.5 no-print shrink-0">
                <div class="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-2.5 text-white space-y-1.5 shadow-sm">
                    <div class="text-[11px] font-heading font-semibold text-amber-300 flex items-center justify-between">
                        <span><i class="fa-solid fa-file-invoice mr-1"></i> เลือกแบบฟอร์มเอกสาร A4 ด้านขวา</span>
                        <span class="text-[10px] text-slate-300 font-normal">คลิกสลับแบบฟอร์มได้ทันที</span>
                    </div>
                    <div class="grid grid-cols-3 gap-1.5 text-[11px] font-heading font-semibold">
                        <button type="button" id="logDocTypeBtn_bk06" onclick="switchLogbookDocumentType('bk06')"
                            class="py-2 px-1.5 rounded-lg bg-accent-600 text-white shadow transition text-center leading-tight">
                            แบบ บก. 06<br><span class="text-[9px] font-normal opacity-90">ขออนุมัติจัดซื้อฯ</span>
                        </button>
                        <button type="button" id="logDocTypeBtn_fuel_usage" onclick="switchLogbookDocumentType('fuel_usage')"
                            class="py-2 px-1.5 rounded-lg bg-slate-700/80 text-slate-200 hover:bg-slate-700 transition text-center leading-tight">
                            ทะเบียนคุมใช้<br><span class="text-[9px] font-normal opacity-90">น้ำมันเชื้อเพลิง</span>
                        </button>
                        <button type="button" id="logDocTypeBtn_fuel_purchase" onclick="switchLogbookDocumentType('fuel_purchase')"
                            class="py-2 px-1.5 rounded-lg bg-slate-700/80 text-slate-200 hover:bg-slate-700 transition text-center leading-tight">
                            ทะเบียนคุมจัดซื้อ<br><span class="text-[9px] font-normal opacity-90">น้ำมันเชื้อเพลิง</span>
                        </button>
                    </div>
                    <div class="pt-1.5 border-t border-slate-700/80 flex items-center justify-between text-[11px]">
                        <label class="inline-flex items-center gap-1.5 cursor-pointer text-slate-200">
                            <input type="checkbox" id="logBlankTemplateChk" onchange="renderLogbookPreviewAndList()" class="w-3.5 h-3.5 rounded text-accent-500">
                            <span>พิมพ์แบบฟอร์มเปล่า (ไม่ดึงข้อมูลลงตาราง)</span>
                        </label>
                        <button type="button" onclick="recalculateBk06InlineTable()" class="text-[10px] text-amber-300 hover:underline font-semibold">
                            <i class="fa-solid fa-calculator mr-0.5"></i> คำนวณยอดรวมในตาราง
                        </button>
                    </div>
                </div>

                <div id="bk06QuickHeaderBox" class="bg-amber-50/90 border border-amber-200 rounded-xl p-3 space-y-2">
                    <div class="flex items-center justify-between">
                        <span class="font-heading font-bold text-xs text-amber-900">
                            <i class="fa-solid fa-file-pen text-amber-600"></i> ข้อมูลหัวเอกสาร แบบ บก. 06 (หรือคลิกแก้ในกระดาษขวา)
                        </span>
                        <button type="button" id="bk06QuickHeaderSaveBtn" onclick="saveLogbookHeaderSettings()" class="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-semibold">
                            บันทึกหัวกระดาษ
                        </button>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ตามรายงานขอซื้อเลขที่</label>
                            <input type="text" id="bk06QuickDocNo" oninput="syncBk06QuickHeaderToMain('docNo', this.value)" placeholder="เช่น สธ 0421.8/..."
                                class="w-full rounded-lg border border-amber-300 px-2 py-1 text-xs bg-white">
                        </div>
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ลงวันที่</label>
                            <input type="text" id="bk06QuickDocDate" oninput="syncBk06QuickHeaderToMain('docDate', this.value)" placeholder="เช่น 14 ธันวาคม 2569"
                                class="w-full rounded-lg border border-amber-300 px-2 py-1 text-xs bg-white">
                        </div>
                    </div>
                    <div>
                        <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">โครงการ</label>
                        <input type="text" id="bk06QuickProjectName" oninput="syncBk06QuickHeaderToMain('projectName', this.value)" placeholder="ระบุชื่อโครงการ..."
                            class="w-full rounded-lg border border-amber-300 px-2 py-1 text-xs bg-white">
                    </div>
                </div>

                <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                    <div class="flex items-center justify-between">
                        <span class="font-heading font-bold text-xs text-slate-800"><i class="fa-solid fa-filter text-moph-600"></i> เลือกเดือนและคันรถที่ต้องการสรุป</span>
                        <button type="button" onclick="switchLogbookLeftTab('entry'); resetLogbookEntryForm();" class="text-[11px] font-semibold text-accent-600 hover:underline">+ เพิ่มรายการใหม่</button>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[11px] font-semibold text-slate-600 mb-0.5">เดือนที่สรุป</label>
                            <select id="logFilterMonth" onchange="handleLogbookFilterChange()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-semibold"></select>
                        </div>
                        <div>
                            <label class="block text-[11px] font-semibold text-slate-600 mb-0.5">ปี พ.ศ.</label>
                            <select id="logFilterYear" onchange="handleLogbookFilterChange()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-semibold"></select>
                        </div>
                    </div>
                    <div>
                        <label class="block text-[11px] font-semibold text-slate-600 mb-0.5">รถยนต์ราชการ</label>
                        <select id="logFilterVehicle" onchange="renderLogbookPreviewAndList()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-semibold">
                            <option value="all">แสดงรวมทุกคัน (รถตู้ & รถกระบะ)</option>
                            <option value="รถตู้ 1 นง 8148 กรุงเทพมหานคร">รถตู้ 1 นง 8148 กรุงเทพมหานคร</option>
                            <option value="รถกระบะ 4กษ 7359 กรุงเทพมหานคร">รถกระบะ 4กษ 7359 กรุงเทพมหานคร</option>
                        </select>
                    </div>
                </div>

                <div class="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-[11px] font-heading font-semibold">
                    <button type="button" id="logTabBtn_entry" onclick="switchLogbookLeftTab('entry')"
                        class="py-1.5 px-2 rounded-lg bg-accent-600 text-white shadow-xs transition text-center">
                        <i class="fa-solid fa-gas-pump mr-0.5"></i> บันทึกข้อมูล
                    </button>
                    <button type="button" id="logTabBtn_header" onclick="switchLogbookLeftTab('header')"
                        class="py-1.5 px-2 rounded-lg text-slate-700 hover:bg-white transition text-center">
                        <i class="fa-solid fa-file-signature mr-0.5"></i> หัวกระดาษ/ลงนาม
                    </button>
                    <button type="button" id="logTabBtn_list" onclick="switchLogbookLeftTab('list')"
                        class="py-1.5 px-2 rounded-lg text-slate-700 hover:bg-white transition text-center">
                        <i class="fa-solid fa-list-check mr-0.5"></i> รายการ (<span id="logTabCountText">0</span>)
                    </button>
                </div>

                <!-- Tab 1: Entry Form -->
                <form id="vehicleLogEntryForm" onsubmit="saveVehicleLogEntry(event)" class="bg-orange-50/50 border border-orange-200 rounded-xl p-3.5 space-y-2.5">
                    <div class="flex items-center justify-between">
                        <h4 id="logEntryFormHeader" class="font-heading font-bold text-xs text-accent-700 uppercase tracking-wide">
                            <i class="fa-solid fa-pen-to-square"></i> บันทึกเลขไมล์ & การเติมน้ำมัน
                        </h4>
                        <span id="logLinkedBadge" class="hidden px-2 py-0.5 rounded bg-moph-100 text-moph-800 text-[10px] font-bold">เชื่อมจากตารางคิวรถ</span>
                    </div>

                    <input type="hidden" id="logEntryId" value="">
                    <input type="hidden" id="logLinkedBookingId" value="">

                    <div class="bg-white border border-moph-200 rounded-lg p-2">
                        <label class="block text-[11px] font-bold text-moph-800 mb-1">
                            <i class="fa-solid fa-link text-moph-600"></i> เชื่อมโยงจากรายการขอใช้รถ (เลือกเพื่อดึงข้อมูลอัตโนมัติ)
                        </label>
                        <select id="logBookingSelector" onchange="handleLogBookingSelectChange()" class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-slate-50 focus:bg-white font-medium">
                            <option value="">-- บันทึกอิสระ / เติมน้ำมันทั่วไป --</option>
                        </select>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">รถยนต์ราชการ <span class="text-rose-500">*</span></label>
                            <select id="logVehicleInput" onchange="handleLogVehicleSelectChange()" required class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white font-medium">
                                <option value="รถตู้ 1 นง 8148 กรุงเทพมหานคร">รถตู้ 1 นง 8148</option>
                                <option value="รถกระบะ 4กษ 7359 กรุงเทพมหานคร">รถกระบะ 4กษ 7359</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">พนักงานขับรถ / ผู้ขอเบิก <span class="text-rose-500">*</span></label>
                            <select id="logDriverInput" required class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white font-medium">
                                <option value="นายธีราวัฒน์ อาสนะ">นายธีราวัฒน์ อาสนะ</option>
                                <option value="นายอัศวเทวินทร์ ไพบูลย์">นายอัศวเทวินทร์ ไพบูลย์</option>
                                <option value="นายปฏิพัทธ์ สอนสุภาพ">นายปฏิพัทธ์ สอนสุภาพ</option>
                            </select>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">ผู้ใช้รถ / ผู้ขอใช้รถ</label>
                            <input type="text" id="logRequesterInput" placeholder="ชื่อผู้ขอใช้รถ" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">สถานที่ไปปฏิบัติราชการ / หมายเหตุ <span class="text-rose-500">*</span></label>
                            <input type="text" id="logDestinationInput" required placeholder="สถานที่ไปปฏิบัติงาน / เติมน้ำมัน" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
                        </div>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold text-slate-700 mb-0.5">โครงการ / ภารกิจที่ไปปฏิบัติราชการ</label>
                        <input type="text" id="logPurposeInput" placeholder="ระบุชื่อโครงการ / ภารกิจ (ดึงอัตโนมัติเมื่อเชื่อมจากคิวขอรถ)" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
                    </div>

                    <div class="grid grid-cols-2 gap-2 pt-1 border-t border-orange-200/70">
                        <div>
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">วันที่ออกจากสำนักงาน / วันที่เติม <span class="text-rose-500">*</span></label>
                            <input type="date" id="logDepartDateInput" required class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">เวลาออก (น.) <span class="text-rose-500">*</span></label>
                            <input type="time" id="logDepartTimeInput" required value="08:30" class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">วันที่กลับถึงสำนักงาน <span class="text-rose-500">*</span></label>
                            <input type="date" id="logReturnDateInput" required class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">เวลากลับ (น.) <span class="text-rose-500">*</span></label>
                            <input type="time" id="logReturnTimeInput" required value="16:30" class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                        </div>
                    </div>

                    <div class="grid grid-cols-3 gap-2 pt-1 border-t border-orange-200/70">
                        <div>
                            <div class="flex items-center justify-between mb-0.5">
                                <label class="block text-[11px] font-bold text-slate-700">เลขไมล์เริ่มต้น</label>
                                <button type="button" onclick="autoFillLastOdometer(true)" title="ดึงเลขไมล์กลับถึงล่าสุดของรถคันนี้" class="text-[10px] text-moph-700 hover:underline font-semibold">ดึงไมล์ล่าสุด</button>
                            </div>
                            <input type="number" id="logStartMileInput" min="0" step="1" oninput="calcLogbookDistance()" placeholder="เช่น 125400"
                                class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white font-mono font-bold">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">เลขไมล์กลับถึง</label>
                            <input type="number" id="logEndMileInput" min="0" step="1" oninput="calcLogbookDistance()" placeholder="เว้นว่างได้"
                                class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white font-mono font-bold">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold text-moph-700 mb-0.5">ระยะวิ่ง (กม.)</label>
                            <input type="number" id="logDistanceInput" min="0" step="1" readonly value="0"
                                class="w-full rounded-lg border border-moph-300 bg-moph-50 text-moph-800 px-2 py-1.5 text-xs font-mono font-bold text-center">
                        </div>
                    </div>

                    <div class="pt-1.5 border-t border-orange-200/70 space-y-2">
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[11px] font-bold text-slate-700 mb-0.5">หมวดงบประมาณน้ำมัน</label>
                                <select id="logBudgetCategoryInput" class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white font-semibold text-moph-800">
                                    <option value="งบไปราชการ">งบไปราชการ</option>
                                    <option value="งบโครงการ">งบโครงการ</option>
                                    <option value="งบประมาณ">งบประมาณ</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-[11px] font-bold text-slate-700 mb-0.5">ประเภท/รายการน้ำมัน</label>
                                <input type="text" id="logFuelTypeInput" value="ดีเซล B7" placeholder="เช่น ดีเซล B7"
                                    class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white font-medium">
                            </div>
                        </div>

                        <div class="flex items-center justify-between">
                            <label class="block text-[11px] font-bold text-accent-800">
                                <i class="fa-solid fa-receipt text-accent-600"></i> รายการเติมน้ำมัน (ลิตร / ราคาต่อหน่วย / บาท / เลขที่บิล)
                            </label>
                            <button type="button" onclick="addLogFuelBillRow()"
                                class="px-2.5 py-1 rounded-lg bg-accent-600 hover:bg-accent-700 text-white text-[11px] font-heading font-semibold shadow-xs transition flex items-center gap-1">
                                <i class="fa-solid fa-plus"></i> เพิ่มบิลน้ำมัน
                            </button>
                        </div>

                        <div class="grid grid-cols-12 gap-1 px-1.5 text-[10px] font-semibold text-slate-500">
                            <div class="col-span-3 text-right">จำนวน (ลิตร)</div>
                            <div class="col-span-3 text-right">ราคา/หน่วย</div>
                            <div class="col-span-3 text-right">จำนวนเงิน (บ.)</div>
                            <div class="col-span-2">เลขที่บิล</div>
                            <div class="col-span-1"></div>
                        </div>

                        <div id="logFuelBillsContainer" class="space-y-1.5"></div>

                        <div class="bg-white border border-accent-200 rounded-lg px-2.5 py-1.5 flex items-center justify-between text-[11px]">
                            <span class="font-semibold text-slate-600">รวมเติมน้ำมันทั้งหมด (<span id="logFuelBillCountText">1</span> บิล):</span>
                            <div class="font-heading font-bold text-accent-700">
                                <span id="logFuelTotalLitersDisplay">0.00</span> ลิตร • <span id="logFuelTotalCostDisplay">0.00</span> บาท
                            </div>
                        </div>
                    </div>

                    <div class="flex items-center justify-end gap-2 pt-1">
                        <button type="button" onclick="resetLogbookEntryForm()" class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-600 text-xs font-medium">ล้างค่า</button>
                        <button type="submit" class="px-4 py-1.5 rounded-lg bg-accent-600 hover:bg-accent-700 text-white text-xs font-heading font-semibold shadow-sm flex items-center gap-1.5">
                            <i class="fa-solid fa-floppy-disk"></i> บันทึกข้อมูลลงใบสรุป & แบบ 4
                        </button>
                    </div>

                    <div class="bg-indigo-50 border border-indigo-200 rounded-lg p-2.5 text-[11px] text-indigo-950 space-y-1.5">
                        <div class="font-heading font-bold text-indigo-800 flex items-center gap-1">
                            <i class="fa-solid fa-wand-magic-sparkles text-indigo-600"></i> เชื่อมต่ออัตโนมัติกับ "แบบบันทึกการใช้รถ (แบบ 4)"
                        </div>
                        <p class="leading-relaxed text-slate-700">
                            เมื่อบันทึกเลขไมล์ออก–กลับ วันเวลา รถยนต์ พนักงานขับรถ สถานที่ และระยะทางในหน้าต่างนี้ ข้อมูลจะถูก<strong>ถ่ายโอนไปลงตารางแบบ 4 และแบบฟอร์มน้ำมันทั้ง 3 แบบโดยอัตโนมัติทันที</strong>
                        </p>
                        <button type="button" onclick="openForm4FromLogbook()"
                            class="w-full py-1.5 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-heading font-semibold shadow-xs transition flex items-center justify-center gap-1.5">
                            <i class="fa-solid fa-book-open"></i> เปิดดู / พิมพ์แบบบันทึกการใช้รถ (แบบ 4)
                        </button>
                    </div>
                </form>

                <!-- Tab 2: Header Settings -->
                <div id="logbookHeaderSettingsPanel" class="hidden bg-moph-50/70 border border-moph-200 rounded-xl p-3.5 space-y-3">
                    <div class="font-heading font-bold text-xs text-moph-900 flex items-center justify-between">
                        <span><i class="fa-solid fa-file-invoice text-moph-600"></i> ตั้งค่าหัวกระดาษ & ผู้ลงนามในแบบฟอร์ม</span>
                        <span class="text-[10px] text-moph-700 bg-white px-2 py-0.5 rounded border border-moph-200">แก้ในตารางขวาได้โดยตรง</span>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">หมวดงบประมาณที่แสดง</label>
                            <select id="logFilterBudgetType" onchange="loadLogbookHeaderSettingsForSelection(); renderLogbookPreviewAndList();" class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white font-semibold">
                                <option value="all">รวมทุกหมวดงบประมาณ</option>
                                <option value="งบไปราชการ">งบไปราชการ</option>
                                <option value="งบโครงการ">งบโครงการ</option>
                                <option value="งบประมาณ">งบประมาณ</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">เลขที่รายงานขอซื้อฯ (แบบ บก. 06)</label>
                            <input type="text" id="logApprovalDocNo" oninput="renderLogbookPreviewAndList()" placeholder="เช่น สธ 0421.8/..."
                                class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                        </div>
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ลงวันที่ (รายงานขอซื้อฯ)</label>
                            <input type="text" id="logApprovalDocDate" oninput="renderLogbookPreviewAndList()" placeholder="เช่น 14 ธันวาคม 2569"
                                class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                        </div>
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">วงเงินที่ให้ความเห็นชอบ (บาท)</label>
                            <input type="text" id="logApprovedBudgetLimit" oninput="renderLogbookPreviewAndList()" placeholder="เช่น 20,000"
                                class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                        </div>
                        <div class="col-span-2">
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ชื่อโครงการ (สำหรับหัวกระดาษ แบบ บก. 06)</label>
                            <input type="text" id="logProjectNameInput" oninput="renderLogbookPreviewAndList()" placeholder="เช่น โครงการดำเนินงานด้านสุขภาพจิตในพื้นที่เขตสุขภาพที่ 8"
                                class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                        </div>
                        <div class="col-span-2">
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">วงเงินสะสมยกมา (บาท — สำหรับทะเบียนคุมจัดซื้อ)</label>
                            <input type="number" id="logCarriedForwardBudget" value="0" min="0" step="0.01" oninput="renderLogbookPreviewAndList()"
                                class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white font-mono">
                        </div>
                    </div>

                    <div class="pt-2 border-t border-moph-200/80 space-y-2">
                        <div class="text-[11px] font-heading font-bold text-slate-700">ผู้ลงนามท้ายแบบฟอร์ม (แบบ บก. 06 / ทะเบียนคุมน้ำมัน)</div>
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ชื่อ-สกุล ผู้จัดทำ / ผู้บันทึก</label>
                                <input type="text" id="logRecorderNameInput" value="นายอัศวเทวินทร์ ไพบูลย์" oninput="renderLogbookPreviewAndList()"
                                    class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white font-medium">
                            </div>
                            <div>
                                <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ตำแหน่งผู้จัดทำ / ผู้บันทึก</label>
                                <input type="text" id="logRecorderPosInput" value="พนักงานบริการ" oninput="renderLogbookPreviewAndList()"
                                    class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                            </div>
                            <div>
                                <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ชื่อ-สกุล ผู้ตรวจรับ / ผู้ตรวจสอบ</label>
                                <input type="text" id="logReviewerNameInput" value="นางสาวมัณฑิกา ประชากิจ" oninput="renderLogbookPreviewAndList()"
                                    class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white font-medium">
                            </div>
                            <div>
                                <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ตำแหน่งผู้ตรวจรับ / ผู้ตรวจสอบ</label>
                                <input type="text" id="logReviewerPosInput" value="นักวิชาการสาธารณสุขชำนาญการ" oninput="renderLogbookPreviewAndList()"
                                    class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                            </div>
                        </div>
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">วันที่ลงนามในเอกสาร</label>
                            <input type="text" id="logPrintDateInput" oninput="renderLogbookPreviewAndList()" placeholder="เช่น 14 ธันวาคม 2569"
                                class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                        </div>
                        <div class="flex justify-end pt-1">
                            <button type="button" onclick="saveLogbookHeaderSettings()" class="px-4 py-1.5 rounded-lg bg-moph-600 hover:bg-moph-700 text-white text-xs font-heading font-semibold shadow-sm flex items-center gap-1.5">
                                <i class="fa-solid fa-floppy-disk"></i> บันทึกค่าหัวกระดาษ & ผู้ลงนาม
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Tab 3: Recorded Entries List -->
                <div id="logbookSavedListPanel" class="hidden space-y-2">
                    <div class="flex items-center justify-between">
                        <span class="font-heading font-bold text-xs text-slate-800">
                            <i class="fa-solid fa-clock-rotate-left text-accent-600"></i> รายการที่บันทึกในเดือนที่เลือก
                        </span>
                        <span id="logMonthCountBadge" class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">0 รายการ</span>
                    </div>
                    <div id="logSavedEntriesList" class="space-y-1.5 max-h-[420px] overflow-y-auto pr-0.5 text-xs"></div>
                </div>
            </div>

            <!-- Right Panel: Centered Scrollable A4 Official Sheet (3 Switchable Official Forms) -->
            <div id="logbookScrollWrapper" class="flex-1 min-w-0 bg-slate-700/95 overflow-auto p-4 sm:p-6 flex flex-col items-center">
                <div id="logbookPrintArea" class="a4-paper-sheet" style="padding: 12mm 14mm;">
                    <div class="a4-fixed-container" style="width: 182mm; max-width: 182mm;">

                        <!-- SHEET 1: แบบ บก. 06 -->
                        <div id="pLogSheet_bk06" style="display: block;">
                            <div style="text-align: right; font-size: 13.5pt; margin-bottom: 4px;" contenteditable="true">
                                แบบ บก. 06
                            </div>
                            <div style="text-align: center; font-size: 14.5pt; line-height: 1.5; margin-bottom: 4px;">
                                รายการขออนุมัติจัดซื้อน้ำมันเชื้อเพลิง ตามรายงานขอซื้อเลขที่<span id="pBk06_docNo" contenteditable="true" style="display: inline-block; min-width: 34mm; border-bottom: 1.2px dotted #000000; text-align: center; padding: 0 4px;">&nbsp;</span>ลงวันที่<span id="pBk06_docDate" contenteditable="true" style="display: inline-block; min-width: 42mm; border-bottom: 1.2px dotted #000000; text-align: center; padding: 0 4px;">&nbsp;</span>
                            </div>
                            <div style="text-align: center; font-size: 14.5pt; line-height: 1.5; margin-bottom: 10px;">
                                โครงการ<span id="pBk06_projectName" contenteditable="true" style="display: inline-block; min-width: 162mm; border-bottom: 1.2px dotted #000000; text-align: left; padding: 0 6px;">&nbsp;</span>
                            </div>

                            <table style="width: 100%; border-collapse: collapse; font-size: 12pt; line-height: 1.35; margin-bottom: 16px; table-layout: fixed;">
                                <colgroup>
                                    <col style="width: 7%;"><col style="width: 12.5%;"><col style="width: 19%;"><col style="width: 11.5%;">
                                    <col style="width: 11.5%;"><col style="width: 13%;"><col style="width: 14.5%;"><col style="width: 11%;">
                                </colgroup>
                                <thead>
                                    <tr style="background-color: #ffffff; font-weight: normal;">
                                        <th style="border: 1px solid #000; padding: 6px 2px; text-align: center; vertical-align: middle;">ลำดับ</th>
                                        <th style="border: 1px solid #000; padding: 6px 3px; text-align: center; vertical-align: middle;">วัน/เดือน/ปี</th>
                                        <th style="border: 1px solid #000; padding: 6px 4px; text-align: center; vertical-align: middle;">ประเภท/รายการ</th>
                                        <th style="border: 1px solid #000; padding: 6px 3px; text-align: center; vertical-align: middle;">จำนวน(ลิตร)</th>
                                        <th style="border: 1px solid #000; padding: 6px 3px; text-align: center; vertical-align: middle;">ราคาต่อหน่วย</th>
                                        <th style="border: 1px solid #000; padding: 6px 3px; text-align: center; vertical-align: middle;">จำนวนเงิน(บาท)</th>
                                        <th style="border: 1px solid #000; padding: 6px 3px; text-align: center; vertical-align: middle;">ผู้ขอเบิก</th>
                                        <th style="border: 1px solid #000; padding: 6px 3px; text-align: center; vertical-align: middle;">หมายเหตุ</th>
                                    </tr>
                                </thead>
                                <tbody id="pBk06_tableBody" oninput="recalculateBk06InlineTable(event)"></tbody>
                                <tfoot>
                                    <tr style="background-color: #ffffff;">
                                        <td colspan="4" style="border: 1px solid #000; padding: 6px 6px; text-align: left; vertical-align: middle;">
                                            รวมเป็นเงินทั้งสิ้น (ตัวอักษร) (<span id="pBk06_thaiBahtText" contenteditable="true" style="display: inline-block; min-width: 46mm; border-bottom: 1.2px dotted #000000; text-align: center; padding: 0 4px;">&nbsp;</span>)
                                        </td>
                                        <td style="border: 1px solid #000; padding: 6px 4px; text-align: center; vertical-align: middle;">รวม</td>
                                        <td id="pBk06_totalCost" contenteditable="true" style="border: 1px solid #000; padding: 6px 5px; text-align: right; vertical-align: middle;">&nbsp;</td>
                                        <td style="border: 1px solid #000; padding: 6px 4px;"></td>
                                        <td style="border: 1px solid #000; padding: 6px 4px;"></td>
                                    </tr>
                                </tfoot>
                            </table>

                            <table style="width: 100%; border-collapse: collapse; margin-top: 26px; font-size: 14pt; line-height: 1.6; table-layout: fixed;">
                                <tr>
                                    <td style="width: 50%; text-align: center; vertical-align: top; padding: 4px 8px;">
                                        <div>ลงชื่อ..................................................ผู้จัดทำ</div>
                                        <div style="margin-top: 4px;">( <span id="pBk06_recorderName" contenteditable="true">นายอัศวเทวินทร์ ไพบูลย์</span> )</div>
                                        <div id="pBk06_recorderPos" contenteditable="true">พนักงานบริการ</div>
                                    </td>
                                    <td style="width: 50%; text-align: center; vertical-align: top; padding: 4px 8px;">
                                        <div>ลงชื่อ..................................................ผู้ตรวจรับ</div>
                                        <div style="margin-top: 4px;">( <span id="pBk06_reviewerName" contenteditable="true">นางสาวมัณฑิกา ประชากิจ</span> )</div>
                                        <div id="pBk06_reviewerPos" contenteditable="true">นักวิชาการสาธารณสุขชำนาญการ</div>
                                    </td>
                                </tr>
                            </table>
                        </div>

                        <!-- SHEET 2: ทะเบียนควบคุมการใช้น้ำมันเชื้อเพลิง -->
                        <div id="pLogSheet_fuel_usage" style="display: none;">
                            <div style="text-align: center; font-size: 16pt; margin-bottom: 6px;">
                                ทะเบียนควบคุมการใช้น้ำมันเชื้อเพลิง
                            </div>
                            <div style="text-align: center; font-size: 14pt; margin-bottom: 10px;">
                                ประเภทรถยนต์<span id="pUsage_vehType" contenteditable="true" style="display: inline-block; min-width: 24mm; border-bottom: 1.2px dotted #000000; text-align: center; padding: 0 4px;">&nbsp;</span>หมายเลขทะเบียน<span id="pUsage_vehPlate" contenteditable="true" style="display: inline-block; min-width: 48mm; border-bottom: 1.2px dotted #000000; text-align: center; padding: 0 4px;">&nbsp;</span>ประจำเดือน<span id="pUsage_monthYear" contenteditable="true" style="display: inline-block; min-width: 34mm; border-bottom: 1.2px dotted #000000; text-align: center; padding: 0 4px;">&nbsp;</span>
                            </div>

                            <table style="width: 100%; border-collapse: collapse; font-size: 11pt; line-height: 1.32; margin-bottom: 16px; table-layout: fixed;">
                                <colgroup>
                                    <col style="width: 5%;"><col style="width: 10.5%;"><col style="width: 12.5%;"><col style="width: 11.5%;">
                                    <col style="width: 8.5%;"><col style="width: 9%;"><col style="width: 9.5%;"><col style="width: 14%;">
                                    <col style="width: 12.5%;"><col style="width: 7%;">
                                </colgroup>
                                <thead>
                                    <tr style="background-color: #ffffff; font-weight: normal;">
                                        <th style="border: 1px solid #000; padding: 5px 2px; text-align: center; vertical-align: middle;">ที่</th>
                                        <th style="border: 1px solid #000; padding: 5px 2px; text-align: center; vertical-align: middle;">วัน เดือน ปี</th>
                                        <th style="border: 1px solid #000; padding: 5px 2px; text-align: center; vertical-align: middle;">ใบสั่งจ่าย/ใบเสร็จ/<br>ใบกำกับภาษี</th>
                                        <th style="border: 1px solid #000; padding: 5px 2px; text-align: center; vertical-align: middle;">เลขไมล์</th>
                                        <th style="border: 1px solid #000; padding: 5px 2px; text-align: center; vertical-align: middle;">ระยะทาง<br>(กม.)</th>
                                        <th style="border: 1px solid #000; padding: 5px 2px; text-align: center; vertical-align: middle;">จำนวนน้ำมัน<br>(ลิตร)</th>
                                        <th style="border: 1px solid #000; padding: 5px 2px; text-align: center; vertical-align: middle;">จำนวนเงิน<br>(บาท)</th>
                                        <th style="border: 1px solid #000; padding: 5px 3px; text-align: center; vertical-align: middle;">สถานที่ไปปฏิบัติราชการ</th>
                                        <th style="border: 1px solid #000; padding: 5px 2px; text-align: center; vertical-align: middle;">พนักงานขับรถ</th>
                                        <th style="border: 1px solid #000; padding: 5px 2px; text-align: center; vertical-align: middle;">หมายเหตุ</th>
                                    </tr>
                                </thead>
                                <tbody id="pUsage_tableBody"></tbody>
                                <tfoot>
                                    <tr style="background-color: #ffffff;">
                                        <td colspan="4" style="border: 1px solid #000; padding: 6px 6px; text-align: center; vertical-align: middle;">รวมทั้งสิ้น</td>
                                        <td id="pUsage_totalKm" contenteditable="true" style="border: 1px solid #000; padding: 6px 3px; text-align: right; vertical-align: middle;">&nbsp;</td>
                                        <td id="pUsage_totalLiters" contenteditable="true" style="border: 1px solid #000; padding: 6px 3px; text-align: right; vertical-align: middle;">&nbsp;</td>
                                        <td id="pUsage_totalCost" contenteditable="true" style="border: 1px solid #000; padding: 6px 3px; text-align: right; vertical-align: middle;">&nbsp;</td>
                                        <td style="border: 1px solid #000; padding: 6px 3px;"></td>
                                        <td style="border: 1px solid #000; padding: 6px 3px;"></td>
                                        <td style="border: 1px solid #000; padding: 6px 3px;"></td>
                                    </tr>
                                </tfoot>
                            </table>

                            <table style="width: 100%; border-collapse: collapse; margin-top: 26px; font-size: 14pt; line-height: 1.6; table-layout: fixed;">
                                <tr>
                                    <td style="width: 50%; text-align: center; vertical-align: top; padding: 4px 8px;">
                                        <div>ลงชื่อ..................................................ผู้บันทึก</div>
                                        <div style="margin-top: 4px;">( <span id="pUsage_recorderName" contenteditable="true">นายอัศวเทวินทร์ ไพบูลย์</span> )</div>
                                        <div id="pUsage_recorderPos" contenteditable="true">พนักงานบริการ</div>
                                    </td>
                                    <td style="width: 50%; text-align: center; vertical-align: top; padding: 4px 8px;">
                                        <div>ลงชื่อ..................................................ผู้ตรวจสอบ</div>
                                        <div style="margin-top: 4px;">( <span id="pUsage_reviewerName" contenteditable="true">นางสาวมัณฑิกา ประชากิจ</span> )</div>
                                        <div id="pUsage_reviewerPos" contenteditable="true">นักวิชาการสาธารณสุขชำนาญการ</div>
                                    </td>
                                </tr>
                            </table>
                        </div>

                        <!-- SHEET 3: ทะเบียนควบคุมการจัดซื้อน้ำมันเชื้อเพลิง -->
                        <div id="pLogSheet_fuel_purchase" style="display: none;">
                            <div style="text-align: center; font-weight: bold; font-size: 16pt; margin-bottom: 4px;">
                                ทะเบียนควบคุมการจัดซื้อน้ำมันเชื้อเพลิง (<span id="pLogBudgetHeaderTitle" contenteditable="true">งบไปราชการ</span>)
                            </div>
                            <div style="text-align: center; font-size: 13.5pt; margin-bottom: 8px;">
                                ศูนย์สุขภาพจิตที่ 8 อุดรธานี • ประจำเดือน <span id="pLogMonthYear" style="font-weight: bold;">ธันวาคม พ.ศ. 2569</span> • รถยนต์: <span id="pLogVehicleFilter" style="font-weight: bold;">ทุกคัน</span>
                            </div>

                            <table style="width: 100%; border-collapse: collapse; font-size: 12.5pt; margin-bottom: 8px; table-layout: fixed;">
                                <tr>
                                    <td style="width: 52%; padding: 2px 4px;">
                                        เลขที่รายงานขอซื้อฯ: <span id="pLogApprovalDocNoDisplay" contenteditable="true" style="display: inline-block; min-width: 44mm; border-bottom: 1.2px dotted #1e293b; text-align: center; padding: 0 4px;">&nbsp;</span>
                                    </td>
                                    <td style="width: 48%; padding: 2px 4px; text-align: right;">
                                        วงเงินที่ให้ความเห็นชอบ: <span id="pLogApprovedBudgetDisplay" contenteditable="true" style="display: inline-block; min-width: 38mm; border-bottom: 1.2px dotted #1e293b; text-align: center; padding: 0 4px;">&nbsp;</span>
                                    </td>
                                </tr>
                            </table>

                            <table style="width: 100%; border-collapse: collapse; font-size: 10pt; line-height: 1.3; margin-bottom: 10px; table-layout: fixed;">
                                <colgroup>
                                    <col style="width: 9.5%;"><col style="width: 13%;"><col style="width: 15.5%;"><col style="width: 11.5%;">
                                    <col style="width: 7.5%;"><col style="width: 7.5%;"><col style="width: 8%;"><col style="width: 9.5%;">
                                    <col style="width: 9%;"><col style="width: 9%;">
                                </colgroup>
                                <thead>
                                    <tr>
                                        <th rowspan="2" style="border: 1px solid #000; background-color: #f8fafc; padding: 5px 2px; text-align: center; vertical-align: middle; font-weight: bold;">วัน เดือน ปี</th>
                                        <th rowspan="2" style="border: 1px solid #000; background-color: #f8fafc; padding: 5px 2px; text-align: center; vertical-align: middle; font-weight: bold;">ใบสั่งซื้อ/ใบเสร็จ<br>รับเงิน/ใบกำกับภาษี<br>อย่างใดอย่างหนึ่ง</th>
                                        <th rowspan="2" style="border: 1px solid #000; background-color: #f8fafc; padding: 5px 2px; text-align: center; vertical-align: middle; font-weight: bold;">ประเภทของครุภัณฑ์<br>หรือสิ่งอื่นใดซึ่งใช้<br>น้ำมันเชื้อเพลิงและ<br>หมายเลขทะเบียน</th>
                                        <th rowspan="2" style="border: 1px solid #000; background-color: #f8fafc; padding: 5px 2px; text-align: center; vertical-align: middle; font-weight: bold;">ผู้จัดซื้อ<br>น้ำมัน<br>เชื้อเพลิง</th>
                                        <th colspan="4" style="border: 1px solid #000; background-color: #f8fafc; padding: 4px 2px; text-align: center; vertical-align: middle; font-weight: bold;">รายละเอียดการจัดซื้อน้ำมันเชื้อเพลิง</th>
                                        <th rowspan="2" style="border: 1px solid #000; background-color: #f8fafc; padding: 5px 2px; text-align: center; vertical-align: middle; font-weight: bold;">ลายมือชื่อ<br>ผู้บันทึก<br>รายการ</th>
                                        <th rowspan="2" style="border: 1px solid #000; background-color: #f8fafc; padding: 5px 2px; text-align: center; vertical-align: middle; font-weight: bold;">หมายเหตุ</th>
                                    </tr>
                                    <tr>
                                        <th style="border: 1px solid #000; background-color: #f8fafc; padding: 4px 1px; text-align: center; vertical-align: middle; font-weight: bold;">ประเภท</th>
                                        <th style="border: 1px solid #000; background-color: #f8fafc; padding: 4px 1px; text-align: center; vertical-align: middle; font-weight: bold;">ปริมาณ</th>
                                        <th style="border: 1px solid #000; background-color: #f8fafc; padding: 4px 1px; text-align: center; vertical-align: middle; font-weight: bold;">วงเงิน</th>
                                        <th style="border: 1px solid #000; background-color: #f8fafc; padding: 4px 1px; text-align: center; vertical-align: middle; font-weight: bold;">วงเงินสะสม</th>
                                    </tr>
                                </thead>
                                <tbody id="pLogTableBody"></tbody>
                                <tfoot>
                                    <tr style="font-weight: bold; background-color: #f8fafc;">
                                        <td colspan="5" style="border: 1px solid #000; padding: 6px 6px; text-align: right; vertical-align: middle;">รวมทั้งสิ้น</td>
                                        <td id="pLogTotalLiters" contenteditable="true" style="border: 1px solid #000; padding: 6px 4px; text-align: right; vertical-align: middle;">0.00</td>
                                        <td id="pLogTotalCost" contenteditable="true" style="border: 1px solid #000; padding: 6px 4px; text-align: right; vertical-align: middle;">0.00</td>
                                        <td id="pLogTotalAccumulated" contenteditable="true" style="border: 1px solid #000; padding: 6px 4px; text-align: right; vertical-align: middle;">-</td>
                                        <td style="border: 1px solid #000; padding: 6px 4px;"></td>
                                        <td style="border: 1px solid #000; padding: 6px 4px;"></td>
                                    </tr>
                                </tfoot>
                            </table>

                            <div style="font-size: 11.5pt; line-height: 1.45; margin-bottom: 12px;">
                                <strong>สรุประยะทางวิ่งปฏิบัติราชการรวมประจำเดือน:</strong> <span id="pLogTotalKm" contenteditable="true">0</span> กิโลเมตร
                            </div>

                            <table style="width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 13pt; line-height: 1.5; table-layout: fixed;">
                                <tr>
                                    <td style="width: 50%; text-align: center; vertical-align: top; padding: 2px 6px;">
                                        <div>(ลงชื่อ) .................................................... ผู้บันทึกรายการ</div>
                                        <div style="margin-top: 3px;">(<span id="pLogRecorderName" contenteditable="true">นายอัศวเทวินทร์ ไพบูลย์</span>)</div>
                                        <div>ตำแหน่ง <span id="pLogRecorderPos" contenteditable="true">พนักงานบริการ</span></div>
                                        <div>วันที่ <span id="pLogPrintDate1" contenteditable="true">3 ธันวาคม 2569</span></div>
                                    </td>
                                    <td style="width: 50%; text-align: center; vertical-align: top; padding: 2px 6px;">
                                        <div>(ลงชื่อ) .................................................... ผู้ตรวจสอบ/หัวหน้างาน</div>
                                        <div style="margin-top: 3px;">(<span id="pLogReviewerName" contenteditable="true">นางสาวมัณฑิกา ประชากิจ</span>)</div>
                                        <div>ตำแหน่ง <span id="pLogReviewerPos" contenteditable="true">นักวิชาการสาธารณสุขชำนาญการ</span></div>
                                        <div>วันที่ <span id="pLogPrintDate2" contenteditable="true">3 ธันวาคม 2569</span></div>
                                    </td>
                                </tr>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- 0B. FORM 4 OFFICIAL VEHICLE USAGE RECORD MODAL & EXPORTS (A4 Landscape 297x210mm) -->
    <div id="form4Modal" class="fixed inset-0 z-50 hidden bg-slate-900/75 backdrop-blur-sm flex flex-col overflow-hidden">
        <div class="bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 no-print shrink-0">
            <div class="flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0">
                    <i class="fa-solid fa-book-open text-lg"></i>
                </div>
                <div>
                    <h3 class="font-heading font-bold text-sm sm:text-base">แบบบันทึกการใช้รถ (แบบ 4 — ขนาด A4 แนวนอน 12 คอลัมน์)</h3>
                    <p class="text-[11px] text-slate-300">ดึงข้อมูลจากตารางคิวและเลขไมล์อัตโนมัติ แก้ไขได้ทุกช่อง เพิ่ม/ลบแถวได้ บันทึกและส่งออก Word, PDF, PNG, JPG</p>
                </div>
            </div>

            <div class="flex items-center gap-2 flex-wrap">
                <div class="inline-flex items-center bg-slate-800 border border-slate-700 rounded-xl p-1 text-xs">
                    <span class="px-2 text-slate-400 hidden sm:inline"><i class="fa-solid fa-magnifying-glass"></i> ซูม A4:</span>
                    <button type="button" onclick="setForm4Zoom('auto')" id="f4ZoomBtn_auto" class="px-2 py-1 rounded-lg bg-indigo-600 text-white font-semibold transition">พอดีจอ</button>
                    <button type="button" onclick="setForm4Zoom(0.75)" id="f4ZoomBtn_0_75" class="px-2 py-1 rounded-lg text-slate-300 hover:bg-slate-700 transition">75%</button>
                    <button type="button" onclick="setForm4Zoom(0.9)" id="f4ZoomBtn_0_9" class="px-2 py-1 rounded-lg text-slate-300 hover:bg-slate-700 transition">90%</button>
                    <button type="button" onclick="setForm4Zoom(1)" id="f4ZoomBtn_1" class="px-2 py-1 rounded-lg text-slate-300 hover:bg-slate-700 transition">100%</button>
                </div>

                <button type="button" onclick="saveForm4ToCloud()" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-floppy-disk"></i> บันทึกแบบ 4
                </button>
                <button type="button" onclick="exportForm4ToWord()" class="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-file-word"></i> Word (.doc)
                </button>
                <button type="button" onclick="exportForm4ToPDF()" class="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-file-pdf"></i> PDF
                </button>
                <button type="button" onclick="exportForm4ToImage('png')" class="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-file-image"></i> PNG
                </button>
                <button type="button" onclick="exportForm4ToImage('jpeg')" class="px-3 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-image"></i> JPG
                </button>
                <button type="button" onclick="printForm4Direct()" class="px-3.5 py-2 bg-moph-600 hover:bg-moph-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-print"></i> สั่งพิมพ์ A4
                </button>
                <button type="button" onclick="closeModal('form4Modal')" class="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition ml-1" title="ปิดหน้าต่าง">
                    <i class="fa-solid fa-xmark text-base"></i>
                </button>
            </div>
        </div>

        <div class="flex-1 flex flex-col lg:flex-row overflow-hidden">
            <div class="w-full lg:w-[440px] bg-white border-r border-slate-200 overflow-y-auto p-4 space-y-4 no-print shrink-0">
                <div class="bg-gradient-to-br from-indigo-50 via-blue-50 to-slate-50 border border-indigo-200 rounded-xl p-3 space-y-1.5 text-xs">
                    <div class="font-heading font-bold text-indigo-900 flex items-center gap-1.5">
                        <i class="fa-solid fa-circle-info text-indigo-600"></i> คำอธิบายการใช้งาน "แบบ 4 (บันทึกการใช้รถ)"
                    </div>
                    <ul class="space-y-1 text-[11px] text-slate-700 leading-relaxed list-disc pl-4">
                        <li><strong>แบบ 4 คืออะไร:</strong> แบบฟอร์มบันทึกการใช้รถยนต์ราชการประจำเดือน (แยกตามทะเบียนรถ) เพื่อคุมเลขไมล์ออก–กลับ ระยะทาง และภารกิจการเดินทาง</li>
                        <li><strong>ถ่ายโอนข้อมูลอัตโนมัติ:</strong> เมื่อลงเลขไมล์ในหน้าต่าง <em>"บันทึกไมล์/เติมน้ำมัน"</em> ข้อมูลเลขไมล์ รถยนต์ พนักงานขับรถ สถานที่ และระยะทาง จะถูกถ่ายโอนมาลงตารางแบบ 4 โดยอัตโนมัติทันที</li>
                        <li><strong>การลงนามผู้บันทึก:</strong> ระบบจะดึงชื่อและตำแหน่งของยูสเซอร์ที่เข้าสู่ระบบมาลงนามเป็น <strong>"ผู้บันทึก"</strong> ตรงข้างล่างสุดให้อัตโนมัติ</li>
                    </ul>
                </div>

                <div class="bg-indigo-50/70 border border-indigo-200 rounded-xl p-3 space-y-2.5">
                    <div class="flex items-center justify-between">
                        <span class="font-heading font-bold text-xs text-indigo-900">
                            <i class="fa-solid fa-filter text-indigo-600"></i> เลือกเดือนและทะเบียนรถ (ดึงข้อมูลอัตโนมัติ)
                        </span>
                        <button type="button" onclick="rebuildForm4FromSystemData(true)" class="px-2 py-0.5 rounded bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-semibold transition">
                            <i class="fa-solid fa-rotate"></i> ดึงจากคิวรถ & ไมล์ใหม่
                        </button>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[11px] font-semibold text-slate-600 mb-0.5">เดือน</label>
                            <select id="f4FilterMonth" onchange="loadForm4ForSelection()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-semibold"></select>
                        </div>
                        <div>
                            <label class="block text-[11px] font-semibold text-slate-600 mb-0.5">ปี พ.ศ.</label>
                            <select id="f4FilterYear" onchange="loadForm4ForSelection()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-semibold"></select>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[11px] font-semibold text-slate-600 mb-0.5">ทะเบียนรถยนต์ราชการ</label>
                            <select id="f4FilterVehicle" onchange="handleForm4VehicleFilterChange()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-semibold">
                                <option value="รถตู้ 1 นง 8148 กรุงเทพมหานคร">รถตู้ 1 นง 8148 กรุงเทพมหานคร</option>
                                <option value="รถกระบะ 4กษ 7359 กรุงเทพมหานคร">รถกระบะ 4กษ 7359 กรุงเทพมหานคร</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-[11px] font-semibold text-slate-600 mb-0.5">รูปแบบวันที่ในตาราง</label>
                            <select id="f4DateFormatSelect" onchange="reformatForm4DatesAndRender()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-semibold">
                                <option value="en">ตามตัวอย่าง (26 November 2026)</option>
                                <option value="th">ภาษาไทย (26 พฤศจิกายน 2569)</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                    <div class="font-heading font-bold text-xs text-slate-800">
                        <i class="fa-solid fa-heading text-moph-600"></i> แก้ไขข้อความหัวกระดาษ & ผู้บันทึก (ท้ายตาราง)
                    </div>
                    <div class="grid grid-cols-3 gap-2">
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">มุมขวาบน</label>
                            <input type="text" id="f4_formCode" value="แบบ 4" oninput="renderForm4Preview()" class="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white">
                        </div>
                        <div class="col-span-2">
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ชื่อเรื่องกลางหน้ากระดาษ</label>
                            <input type="text" id="f4_docTitle" value="บันทึกการใช้รถ" oninput="renderForm4Preview()" class="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white font-semibold">
                        </div>
                    </div>
                    <div>
                        <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">หัวตารางทะเบียนรถ</label>
                        <input type="text" id="f4_vehicleHeader" value="รถหมายเลขทะเบียน 1 นง 8148 กรุงเทพมหานคร" oninput="renderForm4Preview()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs bg-white font-semibold">
                    </div>
                    <div class="pt-1 border-t border-slate-200/80 space-y-1.5">
                        <div class="flex items-center justify-between gap-1">
                            <label class="block text-[10px] font-bold text-indigo-800">
                                <i class="fa-solid fa-signature text-indigo-600"></i> ผู้ลงนาม "ผู้บันทึก" ด้านล่างสุดของแบบ 4
                            </label>
                            <button type="button" onclick="useLoggedInUserForForm4Recorder(true)" class="text-[10px] text-moph-700 hover:underline font-semibold">
                                ใช้ชื่อยูสเซอร์ที่ล็อกอิน
                            </button>
                        </div>
                        <select id="f4_recorderPresetSelect" onchange="applyForm4RecorderPreset()" class="w-full rounded-lg border border-indigo-200 px-2 py-1 text-xs bg-indigo-50/40 font-medium text-slate-800">
                            <option value="">-- เลือกชื่อผู้บันทึกจากบุคลากร (หรือใช้ชื่อผู้ล็อกอินอัตโนมัติ) --</option>
                        </select>
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ชื่อ-สกุล ผู้บันทึก</label>
                                <input type="text" id="f4_recorderName" value="นายอัศวเทวินทร์ ไพบูลย์" oninput="markForm4RecorderManual(); renderForm4Preview();" class="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white font-medium">
                            </div>
                            <div>
                                <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ตำแหน่งผู้บันทึก</label>
                                <input type="text" id="f4_recorderPos" value="พนักงานบริการ" oninput="markForm4RecorderManual(); renderForm4Preview();" class="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white">
                            </div>
                        </div>
                    </div>
                    <div class="flex items-center justify-between pt-1">
                        <label class="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                            <input type="checkbox" id="f4_showTotalRowChk" checked onchange="renderForm4Preview()" class="w-3.5 h-3.5 rounded text-indigo-600">
                            <span>แสดงแถวสรุป <strong>"รวม"</strong> ระยะทางท้ายตาราง</span>
                        </label>
                        <label class="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                            <input type="checkbox" id="f4_showRecorderChk" checked onchange="renderForm4Preview()" class="w-3.5 h-3.5 rounded text-indigo-600">
                            <span>แสดงชื่อผู้บันทึก</span>
                        </label>
                    </div>
                </div>

                <div class="space-y-2">
                    <div class="flex items-center justify-between">
                        <span class="font-heading font-bold text-xs text-slate-800">
                            <i class="fa-solid fa-table-list text-indigo-600"></i> รายการในตารางแบบ 4 (<span id="f4RowCountBadge">0</span> แถว)
                        </span>
                        <button type="button" onclick="addForm4Row()" class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-heading font-semibold shadow-xs transition flex items-center gap-1">
                            <i class="fa-solid fa-plus"></i> เพิ่มแถวรายการ
                        </button>
                    </div>
                    <div id="f4RowsEditorContainer" class="space-y-2.5 max-h-[420px] overflow-y-auto pr-1"></div>
                </div>
            </div>

            <div id="form4ScrollWrapper" class="flex-1 min-w-0 bg-slate-700/95 overflow-auto p-4 sm:p-6 flex flex-col items-center">
                <div id="form4PrintArea" class="a4-landscape-sheet">
                    <div class="a4-landscape-container">
                        <div id="p4_formCode" style="text-align: right; font-size: 13.5pt; margin-bottom: 2px;">แบบ 4</div>
                        <div id="p4_docTitle" style="text-align: center; font-weight: bold; font-size: 16pt; margin-bottom: 8px;">บันทึกการใช้รถ</div>
                        <div id="p4_vehicleHeader" style="text-align: left; font-size: 13.5pt; margin-bottom: 4px;">รถหมายเลขทะเบียน 1 นง 8148 กรุงเทพมหานคร</div>

                        <table class="form4-grid-table">
                            <colgroup>
                                <col style="width: 11mm;"><col style="width: 24mm;"><col style="width: 13mm;"><col style="width: 31mm;">
                                <col style="width: 44mm;"><col style="width: 21mm;"><col style="width: 24mm;"><col style="width: 13mm;">
                                <col style="width: 21mm;"><col style="width: 17mm;"><col style="width: 26mm;"><col style="width: 28mm;">
                            </colgroup>
                            <thead>
                                <tr>
                                    <th rowspan="2">ลำดับ<br>ที่</th>
                                    <th colspan="2">ออกเดินทาง</th>
                                    <th rowspan="2">ผู้ใช้รถ</th>
                                    <th rowspan="2">สถานที่ไป</th>
                                    <th rowspan="2">เลขกิโลเมตร<br>ออกเดินทาง</th>
                                    <th colspan="2">กลับสำนักงาน</th>
                                    <th rowspan="2">เลขกิโลเมตร<br>กลับสำนักงาน</th>
                                    <th rowspan="2">รวมระยะทาง<br>กม.</th>
                                    <th rowspan="2">พนักงานขับรถ</th>
                                    <th rowspan="2">หมายเหตุ</th>
                                </tr>
                                <tr>
                                    <th>วันที่</th><th>เวลา</th><th>วันที่</th><th>เวลา</th>
                                </tr>
                            </thead>
                            <tbody id="p4_tableBody"></tbody>
                            <tfoot id="p4_tableFoot">
                                <tr>
                                    <td colspan="8" style="border: none;"></td>
                                    <td style="text-align: center; vertical-align: middle;">รวม</td>
                                    <td id="p4_totalDistanceCell" style="text-align: center; vertical-align: middle;">0</td>
                                    <td colspan="2" style="border: none;"></td>
                                </tr>
                            </tfoot>
                        </table>

                        <div id="p4_recorderFooterBlock" style="margin-top: 16px; display: flex; justify-content: flex-end; padding-right: 14mm; font-size: 13pt; line-height: 1.55;">
                            <div style="text-align: center; min-width: 78mm;">
                                <div>(ลงชื่อ) .................................................... ผู้บันทึก</div>
                                <div style="margin-top: 2px;">(<span id="p4_recorderName">นายอัศวเทวินทร์ ไพบูลย์</span>)</div>
                                <div>ตำแหน่ง <span id="p4_recorderPos">พนักงานบริการ</span></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- 0C. THAI FISCAL YEAR & MONTHLY EXECUTIVE SUMMARY MODAL -->
    <div id="annualSummaryModal" class="fixed inset-0 z-50 hidden bg-slate-900/80 backdrop-blur-sm flex flex-col overflow-hidden">
        <div class="bg-slate-900 text-white px-3 sm:px-4 py-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 border-b border-slate-700 no-print shrink-0">
            <div class="flex items-center gap-2 min-w-0">
                <div class="w-8 h-8 rounded-xl bg-emerald-700 border border-emerald-500 flex items-center justify-center shrink-0">
                    <i class="fa-solid fa-file-contract text-base text-amber-300"></i>
                </div>
                <div class="min-w-0">
                    <h3 class="font-heading font-bold text-xs sm:text-sm truncate">สรุปประจำปีงบประมาณ (1 ต.ค. – 30 ก.ย.) & รายงานรายเดือนเสนอ ผอ.</h3>
                    <p class="text-[10px] text-slate-300 truncate">บูรณาการข้อมูล แบบ 3 + แบบ 4 + ทะเบียนควบคุมน้ำมัน พร้อมส่งออก Word, PDF, PNG, JPG</p>
                </div>
            </div>

            <div class="flex items-center gap-1.5 flex-wrap shrink-0">
                <div class="inline-flex items-center bg-slate-800 border border-slate-700 rounded-xl p-0.5 text-xs">
                    <span class="px-2 text-slate-400 hidden sm:inline"><i class="fa-solid fa-magnifying-glass"></i> ซูม A4:</span>
                    <button type="button" onclick="setAnnualSummaryZoom('auto')" id="annZoomBtn_auto" class="px-2 py-1 rounded-lg bg-emerald-600 text-white font-semibold transition">พอดีจอ</button>
                    <button type="button" onclick="setAnnualSummaryZoom(0.8)" id="annZoomBtn_0_8" class="px-2 py-1 rounded-lg text-slate-300 hover:bg-slate-700 transition">80%</button>
                    <button type="button" onclick="setAnnualSummaryZoom(1)" id="annZoomBtn_1" class="px-2 py-1 rounded-lg text-slate-300 hover:bg-slate-700 transition">100% (A4)</button>
                </div>

                <button type="button" onclick="saveAnnualSummaryToCloud()" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1 shadow">
                    <i class="fa-solid fa-floppy-disk"></i> บันทึก
                </button>
                <button type="button" onclick="exportAnnualSummaryToWord()" class="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1 shadow">
                    <i class="fa-solid fa-file-word"></i> Word (.doc)
                </button>
                <button type="button" onclick="exportAnnualSummaryToPDF()" class="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1 shadow">
                    <i class="fa-solid fa-file-pdf"></i> PDF
                </button>
                <button type="button" onclick="exportAnnualSummaryToImage('png')" class="px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1 shadow">
                    <i class="fa-solid fa-file-image"></i> PNG
                </button>
                <button type="button" onclick="exportAnnualSummaryToImage('jpeg')" class="px-2.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1 shadow">
                    <i class="fa-solid fa-image"></i> JPG
                </button>
                <button type="button" onclick="printAnnualSummaryDirect()" class="px-3 py-1.5 bg-moph-600 hover:bg-moph-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1 shadow">
                    <i class="fa-solid fa-print"></i> สั่งพิมพ์ A4
                </button>
                <button type="button" onclick="closeModal('annualSummaryModal')" class="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition" title="ปิดหน้าต่าง">
                    <i class="fa-solid fa-xmark text-base"></i>
                </button>
            </div>
        </div>

        <div class="flex-1 flex flex-col lg:flex-row overflow-hidden">
            <div class="w-full lg:w-[430px] bg-white border-r border-slate-200 overflow-y-auto p-4 space-y-4 no-print shrink-0 text-xs">
                <div class="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3.5 space-y-3">
                    <div class="flex items-center justify-between">
                        <span class="font-heading font-bold text-emerald-950 flex items-center gap-1.5">
                            <i class="fa-solid fa-landmark text-emerald-700"></i> กำหนดปีงบประมาณ & รูปแบบรายงาน
                        </span>
                        <span class="px-2 py-0.5 rounded bg-white text-emerald-800 border border-emerald-200 text-[10px] font-bold">ระเบียบราชการไทย</span>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold text-slate-700 mb-1">ปีงบประมาณ พ.ศ. (1 ตุลาคม – 30 กันยายน)</label>
                        <select id="annFiscalYearSelect" onchange="handleAnnualFilterChange()"
                            class="w-full rounded-xl border border-emerald-300 px-3 py-2 text-xs sm:text-sm bg-white font-heading font-bold text-emerald-900 focus:ring-2 focus:ring-emerald-500 outline-none">
                        </select>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold text-slate-700 mb-1">ขอบเขตการพิมพ์ / นำเสนอผู้อำนวยการ</label>
                        <div class="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-xl border border-emerald-200">
                            <button type="button" id="annModeBtn_year" onclick="setAnnualReportMode('year')"
                                class="py-2 px-2.5 rounded-lg bg-emerald-700 text-white font-heading font-semibold text-xs shadow-xs transition text-center">
                                <i class="fa-solid fa-calendar-check block sm:inline mr-1"></i> สรุปทั้งปีงบประมาณ
                            </button>
                            <button type="button" id="annModeBtn_month" onclick="setAnnualReportMode('month')"
                                class="py-2 px-2.5 rounded-lg text-slate-700 hover:bg-emerald-50 font-heading font-semibold text-xs transition text-center">
                                <i class="fa-solid fa-calendar-day block sm:inline mr-1"></i> แยกรายเดือนเสนอ ผอ.
                            </button>
                        </div>
                    </div>

                    <div id="annMonthSelectorWrapper" class="hidden pt-1 border-t border-emerald-200/80">
                        <label class="block text-[11px] font-bold text-emerald-900 mb-1">
                            เลือกเดือนในรอบปีงบประมาณ (เพื่อแยกพิมพ์เสนอผู้อำนวยการ)
                        </label>
                        <select id="annFiscalMonthSelect" onchange="handleAnnualFilterChange()"
                            class="w-full rounded-xl border border-emerald-300 px-3 py-2 text-xs sm:text-sm bg-white font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none">
                        </select>
                    </div>

                    <div>
                        <label class="block text-[11px] font-bold text-slate-700 mb-1">กรองเฉพาะรถยนต์ราชการ</label>
                        <select id="annVehicleFilterSelect" onchange="renderAnnualSummaryPreview()"
                            class="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs bg-white font-semibold text-slate-800">
                            <option value="all">รวมรถยนต์ราชการทั้งหมด (2 คัน)</option>
                            <option value="รถตู้ 1 นง 8148 กรุงเทพมหานคร">เฉพาะรถตู้ 1 นง 8148 กรุงเทพมหานคร</option>
                            <option value="รถกระบะ 4กษ 7359 กรุงเทพมหานคร">เฉพาะรถกระบะ 4กษ 7359 กรุงเทพมหานคร</option>
                        </select>
                    </div>
                </div>

                <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                    <div class="font-heading font-bold text-slate-800 flex items-center gap-1.5">
                        <i class="fa-solid fa-layer-group text-moph-600"></i> องค์ประกอบรายงาน (รวมข้อมูลทุกฟอร์ม)
                    </div>
                    <label class="flex items-start gap-2 cursor-pointer text-slate-700">
                        <input type="checkbox" id="annSecBudgetChk" checked onchange="renderAnnualSummaryPreview()" class="mt-0.5 w-4 h-4 rounded text-emerald-600">
                        <span><strong>ส่วนที่ 2:</strong> ตารางสรุปงบประมาณตามปีงบฯ (12 เดือน ต.ค.–ก.ย. และแยกหมวดงบประมาณน้ำมัน)</span>
                    </label>
                    <label class="flex items-start gap-2 cursor-pointer text-slate-700">
                        <input type="checkbox" id="annSecFleetChk" checked onchange="renderAnnualSummaryPreview()" class="mt-0.5 w-4 h-4 rounded text-emerald-600">
                        <span><strong>ส่วนที่ 3:</strong> ตารางเปรียบเทียบสถิติรถยนต์ราชการ (2 คัน) และพนักงานขับรถ (3 นาย)</span>
                    </label>
                    <label class="flex items-start gap-2 cursor-pointer text-slate-700">
                        <input type="checkbox" id="annSecDriverMatrixChk" checked onchange="renderAnnualSummaryPreview()" class="mt-0.5 w-4 h-4 rounded text-emerald-600">
                        <span><strong>ส่วนที่ 3.1:</strong> ตารางสรุปการใช้รถของพนักงานขับรถรายบุคคลแยกตามเดือนงบประมาณ (เที่ยว / กม.)</span>
                    </label>
                    <label class="flex items-start gap-2 cursor-pointer text-slate-700">
                        <input type="checkbox" id="annSecTripsChk" onchange="renderAnnualSummaryPreview()" class="mt-0.5 w-4 h-4 rounded text-emerald-600">
                        <span><strong>ส่วนที่ 4:</strong> ตารางรายละเอียดการเดินรถและเลขไมล์รายเที่ยว (บูรณาการแบบ 3 + แบบ 4 + ทะเบียนน้ำมัน)</span>
                    </label>
                </div>

                <div class="bg-amber-50/60 border border-amber-200 rounded-xl p-3.5 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                        <label class="font-heading font-bold text-amber-950">
                            <i class="fa-solid fa-pen-nib text-amber-600"></i> สรุปวิเคราะห์ผล & ข้อเสนอแนะเสนอ ผอ.
                        </label>
                        <button type="button" onclick="generateAutoExecutiveNarrative()"
                            class="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-heading font-semibold shadow-xs transition">
                            <i class="fa-solid fa-wand-magic-sparkles"></i> สร้างคำบรรยายอัตโนมัติ
                        </button>
                    </div>
                    <textarea id="annExecutiveRemarksInput" rows="4" oninput="renderAnnualSummaryPreview()"
                        placeholder="พิมพ์สรุปผลการดำเนินงาน ปัญหาอุปสรรค หรือข้อเสนอแนะเพื่อนำเสนอผู้อำนวยการ..."
                        class="w-full rounded-xl border border-amber-300 px-3 py-2 text-xs bg-white leading-relaxed focus:ring-2 focus:ring-amber-500 outline-none"></textarea>
                </div>

                <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                    <div class="font-heading font-bold text-slate-800">
                        <i class="fa-solid fa-signature text-moph-600"></i> ผู้ลงนามในรายงานเสนอผู้อำนวยการ
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ผู้จัดทำรายงาน</label>
                            <input type="text" id="annPreparerName" value="นายอัศวเทวินทร์ ไพบูลย์" oninput="renderAnnualSummaryPreview()"
                                class="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white font-medium">
                        </div>
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ตำแหน่งผู้จัดทำ</label>
                            <input type="text" id="annPreparerPos" value="พนักงานบริการ" oninput="renderAnnualSummaryPreview()"
                                class="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white">
                        </div>
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ผู้ตรวจสอบ / หน.กลุ่มงานฯ</label>
                            <input type="text" id="annReviewerName" value="นางสาวมัณฑิกา ประชากิจ" oninput="renderAnnualSummaryPreview()"
                                class="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white font-medium">
                        </div>
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ตำแหน่งผู้ตรวจสอบ</label>
                            <input type="text" id="annReviewerPos" value="นักวิชาการสาธารณสุขชำนาญการ" oninput="renderAnnualSummaryPreview()"
                                class="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-2 pt-1">
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ผู้อนุมัติ / ผู้อำนวยการศูนย์ฯ</label>
                            <input type="text" id="annDirectorName" value="นางอรัญญา สมัครไทย" oninput="renderAnnualSummaryPreview()"
                                class="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white font-medium">
                        </div>
                        <div>
                            <label class="block text-[10px] font-semibold text-slate-600 mb-0.5">ตำแหน่งผู้อำนวยการ</label>
                            <input type="text" id="annDirectorPos" value="ผู้อำนวยการศูนย์สุขภาพจิตที่ 8" oninput="renderAnnualSummaryPreview()"
                                class="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white">
                        </div>
                    </div>
                </div>
            </div>

            <div id="annualScrollWrapper" class="flex-1 min-w-0 bg-slate-700/95 overflow-auto p-4 sm:p-6 flex flex-col items-center">
                <div id="annualPrintArea" class="a4-paper-sheet" style="padding: 9mm 14mm; font-size: 11.5pt; line-height: 1.28;">
                    <div class="a4-fixed-container" style="width: 182mm; max-width: 182mm;">
                        <table style="width: 100%; border-collapse: collapse; margin-bottom: 3px; table-layout: fixed;">
                            <tr>
                                <td style="width: 58%; font-size: 10.5pt; color: #334155; vertical-align: bottom;">
                                    งานยานพาหนะ กลุ่มงานอำนวยการ ศูนย์สุขภาพจิตที่ 8 อุดรธานี
                                </td>
                                <td style="width: 42%; text-align: right; font-size: 10.5pt; font-weight: bold; color: #065f46; vertical-align: bottom;" id="pAnn_docTag">
                                    รายงานสรุปประจำปีงบประมาณ พ.ศ. 2570
                                </td>
                            </tr>
                        </table>

                        <div style="border-top: 2px solid #065f46; border-bottom: 1.5px solid #065f46; padding: 5px 6px; margin-bottom: 6px; text-align: center; background-color: #f8fafc;">
                            <div id="pAnn_mainTitle" style="font-weight: bold; font-size: 14.5pt; color: #000000; line-height: 1.25;">
                                รายงานสรุปผลการดำเนินงานการใช้รถยนต์ราชการและงบประมาณน้ำมันเชื้อเพลิง
                            </div>
                            <div id="pAnn_subTitle" style="font-size: 12pt; font-weight: bold; color: #065f46; margin-top: 1px;">
                                ประจำปีงบประมาณ พ.ศ. 2570 (ตั้งแต่วันที่ 1 ตุลาคม 2569 ถึงวันที่ 30 กันยายน 2570)
                            </div>
                            <div id="pAnn_vehicleScopeLine" style="font-size: 10.5pt; color: #1e293b; margin-top: 1px;">
                                ขอบเขตข้อมูล: รวมรถยนต์ราชการทั้งหมด (รถตู้ 1 นง 8148 และ รถกระบะ 4กษ 7359) • บูรณาการข้อมูล แบบ 3, แบบ 4 และทะเบียนควบคุมน้ำมัน
                            </div>
                        </div>

                        <div style="font-weight: bold; font-size: 12pt; color: #065f46; margin-bottom: 2px;">
                            1. สรุปภาพรวมผลการดำเนินงานและตัวชี้วัดสำคัญ (Executive Summary)
                        </div>
                        <table style="width: 100%; border-collapse: collapse; margin-bottom: 6px; table-layout: fixed; font-size: 11pt;">
                            <tr>
                                <td style="width: 25%; border: 1px solid #1e293b; padding: 4px 4px; text-align: center; background-color: #ffffff;">
                                    <div style="font-size: 10pt; color: #334155;">ภารกิจไปราชการรวม</div>
                                    <div style="font-size: 13.5pt; font-weight: bold; color: #000000; margin: 1px 0;" id="pAnn_kpiTrips">0 เที่ยว</div>
                                    <div style="font-size: 9.5pt; color: #047857;" id="pAnn_kpiApprovedSub">อนุมัติ/เสร็จสิ้น 0 เที่ยว</div>
                                </td>
                                <td style="width: 25%; border: 1px solid #1e293b; padding: 4px 4px; text-align: center; background-color: #ffffff;">
                                    <div style="font-size: 10pt; color: #334155;">ระยะทางปฏิบัติราชการรวม</div>
                                    <div style="font-size: 13.5pt; font-weight: bold; color: #000000; margin: 1px 0;" id="pAnn_kpiKm">0 กม.</div>
                                    <div style="font-size: 9.5pt; color: #334155;" id="pAnn_kpiAvgKmSub">เฉลี่ย 0 กม./เที่ยว</div>
                                </td>
                                <td style="width: 25%; border: 1px solid #1e293b; padding: 4px 4px; text-align: center; background-color: #ffffff;">
                                    <div style="font-size: 10pt; color: #334155;">ปริมาณน้ำมันเชื้อเพลิงรวม</div>
                                    <div style="font-size: 13.5pt; font-weight: bold; color: #000000; margin: 1px 0;" id="pAnn_kpiLiters">0.00 ลิตร</div>
                                    <div style="font-size: 9.5pt; color: #334155;" id="pAnn_kpiEfficiencySub">อัตราสิ้นเปลือง 0.0 กม./ลิตร</div>
                                </td>
                                <td style="width: 25%; border: 1px solid #1e293b; padding: 4px 4px; text-align: center; background-color: #fffbeb;">
                                    <div style="font-size: 10pt; color: #334155;">งบประมาณค่าน้ำมันรวม</div>
                                    <div style="font-size: 13.5pt; font-weight: bold; color: #b45309; margin: 1px 0;" id="pAnn_kpiCost">0.00 บาท</div>
                                    <div style="font-size: 9.5pt; color: #78350f;" id="pAnn_kpiCostPerKmSub">ต้นทุนเฉลี่ย 0.00 บาท/กม.</div>
                                </td>
                            </tr>
                        </table>

                        <div id="pAnn_section2Wrapper" style="margin-bottom: 6px;">
                            <div id="pAnn_section2Title" style="font-weight: bold; font-size: 12pt; color: #065f46; margin-bottom: 2px;">
                                2. ตารางสรุปผลการดำเนินงานรายเดือนตามปีงบประมาณ (ตุลาคม – กันยายน) และหมวดงบประมาณ
                            </div>
                            <div id="pAnn_section2Content"></div>
                        </div>

                        <div id="pAnn_section3Wrapper" style="margin-bottom: 6px;">
                            <div style="font-weight: bold; font-size: 12pt; color: #065f46; margin-bottom: 2px;">
                                3. สรุปสถิติการใช้งานแยกตามรถยนต์ราชการและพนักงานขับรถ
                            </div>
                            <table style="width: 100%; border-collapse: collapse; table-layout: fixed;">
                                <tr>
                                    <td style="width: 52%; vertical-align: top; padding-right: 4px;">
                                        <table style="width: 100%; border-collapse: collapse; font-size: 10pt; table-layout: fixed;">
                                            <thead>
                                                <tr style="background-color: #f1f5f9; font-weight: bold;">
                                                    <th style="border: 1px solid #1e293b; padding: 3px 3px; text-align: left; width: 47%;">รถยนต์ราชการ</th>
                                                    <th style="border: 1px solid #1e293b; padding: 3px 2px; text-align: center; width: 13%;">เที่ยว</th>
                                                    <th style="border: 1px solid #1e293b; padding: 3px 2px; text-align: right; width: 19%;">ระยะ (กม.)</th>
                                                    <th style="border: 1px solid #1e293b; padding: 3px 2px; text-align: right; width: 21%;">น้ำมัน (บ.)</th>
                                                </tr>
                                            </thead>
                                            <tbody id="pAnn_vehicleTableBody"></tbody>
                                        </table>
                                    </td>
                                    <td style="width: 48%; vertical-align: top; padding-left: 4px;">
                                        <table style="width: 100%; border-collapse: collapse; font-size: 10pt; table-layout: fixed;">
                                            <thead>
                                                <tr style="background-color: #f1f5f9; font-weight: bold;">
                                                    <th style="border: 1px solid #1e293b; padding: 3px 3px; text-align: left; width: 49%;">พนักงานขับรถ (3 นาย)</th>
                                                    <th style="border: 1px solid #1e293b; padding: 3px 2px; text-align: center; width: 14%;">เที่ยว</th>
                                                    <th style="border: 1px solid #1e293b; padding: 3px 2px; text-align: right; width: 21%;">ระยะ (กม.)</th>
                                                    <th style="border: 1px solid #1e293b; padding: 3px 2px; text-align: right; width: 16%;">สัดส่วน</th>
                                                </tr>
                                            </thead>
                                            <tbody id="pAnn_driverTableBody"></tbody>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <div id="pAnn_driverMatrixWrapper" style="margin-top: 5px;">
                                <div id="pAnn_driverMatrixTitle" style="font-weight: bold; font-size: 11pt; color: #1e293b; margin-bottom: 2px;">
                                    รายละเอียดรอบขับและระยะทางรายเดือนของพนักงานขับรถแต่ละคน (เที่ยว / กม.)
                                </div>
                                <div id="pAnn_driverMatrixContent"></div>
                            </div>
                        </div>

                        <div id="pAnn_section4Wrapper" style="display: none; margin-bottom: 6px;">
                            <div style="font-weight: bold; font-size: 12pt; color: #065f46; margin-bottom: 2px;">
                                4. รายละเอียดการเดินรถ เลขไมล์ และค่าน้ำมันรายเที่ยว (บูรณาการแบบ 3, แบบ 4 และทะเบียนน้ำมัน)
                            </div>
                            <table style="width: 100%; border-collapse: collapse; font-size: 10pt; line-height: 1.25; table-layout: fixed;">
                                <colgroup>
                                    <col style="width: 6%;"><col style="width: 15%;"><col style="width: 28%;">
                                    <col style="width: 18%;"><col style="width: 19%;"><col style="width: 14%;">
                                </colgroup>
                                <thead>
                                    <tr style="background-color: #f1f5f9; font-weight: bold;">
                                        <th style="border: 1px solid #1e293b; padding: 3px 2px; text-align: center;">ที่</th>
                                        <th style="border: 1px solid #1e293b; padding: 3px 3px; text-align: center;">วัน-เวลาเดินทาง</th>
                                        <th style="border: 1px solid #1e293b; padding: 3px 4px; text-align: left;">สถานที่ไปราชการ / ภารกิจ / ผู้ขอ</th>
                                        <th style="border: 1px solid #1e293b; padding: 3px 3px; text-align: left;">รถยนต์ / พขร.</th>
                                        <th style="border: 1px solid #1e293b; padding: 3px 3px; text-align: center;">เลขไมล์ (ออก–กลับ) / กม.</th>
                                        <th style="border: 1px solid #1e293b; padding: 3px 3px; text-align: right;">น้ำมัน (ล./บ.)</th>
                                    </tr>
                                </thead>
                                <tbody id="pAnn_tripsTableBody"></tbody>
                            </table>
                        </div>

                        <div style="margin-bottom: 7px;">
                            <div id="pAnn_narrativeHeading" style="font-weight: bold; font-size: 12pt; color: #065f46; margin-bottom: 2px;">
                                4. สรุปผลการวิเคราะห์และข้อเสนอแนะเพื่อนำเสนอผู้อำนวยการ
                            </div>
                            <div id="pAnn_remarksDisplay" style="border: 1px solid #64748b; background-color: #ffffff; padding: 5px 8px; min-height: 36px; font-size: 11pt; line-height: 1.35; white-space: pre-line;">
                                -
                            </div>
                        </div>

                        <table style="width: 100%; border-collapse: collapse; margin-top: 4px; font-size: 11.5pt; line-height: 1.35; table-layout: fixed;">
                            <tr>
                                <td style="width: 50%; text-align: center; vertical-align: top; padding: 2px 6px;">
                                    <div>(ลงชื่อ) .................................................... ผู้จัดทำรายงาน</div>
                                    <div style="margin-top: 1px;">(<span id="pAnn_preparerSign">นายอัศวเทวินทร์ ไพบูลย์</span>)</div>
                                    <div>ตำแหน่ง <span id="pAnn_preparerPosSign">พนักงานบริการ</span></div>
                                    <div>วันที่ <span id="pAnn_reportDate1">-</span></div>
                                </td>
                                <td style="width: 50%; text-align: center; vertical-align: top; padding: 2px 6px;">
                                    <div>(ลงชื่อ) .................................................... ผู้ตรวจสอบ</div>
                                    <div style="margin-top: 1px;">(<span id="pAnn_reviewerSign">นางสาวมัณฑิกา ประชากิจ</span>)</div>
                                    <div>ตำแหน่ง <span id="pAnn_reviewerPosSign">นักวิชาการสาธารณสุขชำนาญการ</span></div>
                                    <div>วันที่ <span id="pAnn_reportDate2">-</span></div>
                                </td>
                            </tr>
                        </table>

                        <div style="margin-top: 6px; border: 1.25px solid #1e293b; padding: 6px 10px; font-size: 11.5pt; line-height: 1.38; background-color: #ffffff;">
                            <div style="font-weight: bold; text-align: center; margin-bottom: 2px;">
                                ความเห็น / คำสั่งผู้อำนวยการศูนย์สุขภาพจิตที่ 8
                            </div>
                            <div style="text-align: center; margin-bottom: 5px;">
                                <span style="display: inline-block; width: 12px; height: 12px; border: 1px solid #000; vertical-align: middle; margin-right: 5px;"></span> ทราบ
                                <span style="display: inline-block; width: 12px; height: 12px; border: 1px solid #000; vertical-align: middle; margin-left: 20px; margin-right: 5px;"></span> เห็นชอบตามเสนอ
                                <span style="margin-left: 16px;">......................................................................................</span>
                            </div>
                            <div style="text-align: center;">
                                <div>(ลงชื่อ) ....................................................................</div>
                                <div style="margin-top: 1px;">(<span id="pAnn_directorSign">นางอรัญญา สมัครไทย</span>)</div>
                                <div><span id="pAnn_directorPosSign">ผู้อำนวยการศูนย์สุขภาพจิตที่ 8</span></div>
                                <div>วันที่ ............ / ............................ / ................</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
`;
