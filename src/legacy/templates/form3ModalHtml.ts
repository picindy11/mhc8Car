import { build24hHourOptions, build24hMinuteOptions } from './timeSelectHelpers';

export const form3ModalHtml = `
    <!-- 10. Official Form 3 Modal (แบบขออนุญาตใช้รถส่วนกลาง แบบ 3 — ตรงตามต้นฉบับ PDF 100%) -->
    <div id="form3Modal" class="fixed inset-0 z-50 hidden bg-slate-900/80 backdrop-blur-sm flex flex-col overflow-hidden">
        <div class="bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 no-print shrink-0">
            <div class="flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-xl bg-moph-600 flex items-center justify-center shrink-0">
                    <i class="fa-solid fa-file-lines text-lg"></i>
                </div>
                <div>
                    <h3 class="font-heading font-bold text-sm sm:text-base">แบบขออนุญาตใช้รถส่วนกลาง (แบบ 3 — ตรงตามแบบฟอร์มต้นฉบับ A4)</h3>
                    <p class="text-[11px] text-slate-300">ดึงข้อมูลจากตารางคิวรถอัตโนมัติ คลิกแก้ข้อความในกระดาษได้ทันที และส่งออก Word, PDF, PNG, JPG</p>
                </div>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
                <div class="inline-flex items-center bg-slate-800 border border-slate-700 rounded-xl p-1 text-xs">
                    <span class="px-2 text-slate-400 hidden sm:inline"><i class="fa-solid fa-magnifying-glass"></i> ซูม A4:</span>
                    <button type="button" onclick="setForm3Zoom('auto')" id="f3ZoomBtn_auto" class="px-2 py-1 rounded-lg bg-moph-600 text-white font-semibold transition">พอดีจอ</button>
                    <button type="button" onclick="setForm3Zoom(0.8)" id="f3ZoomBtn_0_8" class="px-2 py-1 rounded-lg text-slate-300 hover:bg-slate-700 transition">80%</button>
                    <button type="button" onclick="setForm3Zoom(1)" id="f3ZoomBtn_1" class="px-2 py-1 rounded-lg text-slate-300 hover:bg-slate-700 transition">100% (A4)</button>
                </div>
                <button type="button" onclick="exportForm3ToWord()" class="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-file-word"></i> Word (.doc)
                </button>
                <button type="button" onclick="exportForm3ToPDF()" class="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-file-pdf"></i> PDF
                </button>
                <button type="button" onclick="exportForm3ToImage('png')" class="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-file-image"></i> PNG
                </button>
                <button type="button" onclick="exportForm3ToImage('jpeg')" class="px-3 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-image"></i> JPG
                </button>
                <button type="button" onclick="printForm3Direct()" class="px-3.5 py-2 bg-moph-600 hover:bg-moph-700 text-white rounded-xl text-xs font-heading font-semibold transition flex items-center gap-1.5 shadow">
                    <i class="fa-solid fa-print"></i> สั่งพิมพ์ A4
                </button>
                <button type="button" onclick="closeModal('form3Modal')" class="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition ml-1">
                    <i class="fa-solid fa-xmark text-base"></i>
                </button>
            </div>
        </div>

        <div class="flex-1 flex flex-col lg:flex-row overflow-hidden">
            <!-- Left Form Editor -->
            <div class="w-full lg:w-[410px] bg-white border-r border-slate-200 overflow-y-auto p-4 space-y-3 no-print shrink-0 text-xs">
                <div class="bg-moph-50 border border-moph-200 rounded-xl p-3 space-y-2">
                    <label class="block font-heading font-bold text-moph-900">
                        <i class="fa-solid fa-link text-moph-600"></i> ดึงข้อมูลจากตารางคิวขอใช้รถ
                    </label>
                    <select id="f3_bookingSelector" onchange="handleForm3BookingSelect()" class="w-full rounded-lg border border-moph-300 px-2.5 py-1.5 text-xs bg-white font-medium"></select>
                </div>

                <div class="grid grid-cols-2 gap-2">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-0.5">วันที่ยื่นขอใช้รถ</label>
                        <input type="text" id="f3_docDate" oninput="renderForm3Preview()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs">
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-0.5">โทรศัพท์ติดต่อกลับ</label>
                        <input type="text" id="f3_phone" oninput="renderForm3Preview()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs">
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-2">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-0.5">ข้าพเจ้า (ผู้ขอใช้รถ)</label>
                        <select id="f3_requester" onchange="handleForm3RequesterChange()" class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold bg-white"></select>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-0.5">ตำแหน่ง</label>
                        <input type="text" id="f3_position" oninput="renderForm3Preview()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-slate-50">
                    </div>
                </div>

                <div>
                    <label class="block font-semibold text-slate-700 mb-0.5">ขออนุญาตใช้รถราชการไปที่</label>
                    <input type="text" id="f3_location" oninput="renderForm3Preview()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs">
                </div>

                <div class="grid grid-cols-12 gap-2">
                    <div class="col-span-9">
                        <label class="block font-semibold text-slate-700 mb-0.5">เพื่อ (ภารกิจ / โครงการ)</label>
                        <input type="text" id="f3_purpose" oninput="renderForm3Preview()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs">
                    </div>
                    <div class="col-span-3">
                        <label class="block font-semibold text-slate-700 mb-0.5">ผู้โดยสาร (คน)</label>
                        <input type="number" id="f3_passengers" min="1" value="1" oninput="renderForm3Preview()" class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-center font-bold">
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-2">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-0.5">ในวันที่</label>
                        <input type="date" id="f3_startDate" onchange="syncForm3EndDateMin(); renderForm3Preview();" class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-0.5">เวลาออก (24 ชม.)</label>
                        <input type="hidden" id="f3_startTime" value="08.30">
                        <div class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white flex items-center justify-center gap-1">
                            <select id="f3_startTimeHour" onchange="sync24hTimeSelectToHidden('f3_startTime', 'f3_startTimeHour', 'f3_startTimeMin', '.'); renderForm3Preview();"
                                class="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer" aria-label="ชั่วโมงออก แบบ 3">
                                ${build24hHourOptions('08')}
                            </select>
                            <span class="font-bold text-slate-500">.</span>
                            <select id="f3_startTimeMin" onchange="sync24hTimeSelectToHidden('f3_startTime', 'f3_startTimeHour', 'f3_startTimeMin', '.'); renderForm3Preview();"
                                class="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer" aria-label="นาทีออก แบบ 3">
                                ${build24hMinuteOptions('30')}
                            </select>
                            <span class="text-slate-500 font-medium">น.</span>
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-0.5">ถึงวันที่</label>
                        <input type="date" id="f3_endDate" onchange="renderForm3Preview()" class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-0.5">เวลากลับ (24 ชม.)</label>
                        <input type="hidden" id="f3_endTime" value="16.30">
                        <div class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white flex items-center justify-center gap-1">
                            <select id="f3_endTimeHour" onchange="sync24hTimeSelectToHidden('f3_endTime', 'f3_endTimeHour', 'f3_endTimeMin', '.'); renderForm3Preview();"
                                class="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer" aria-label="ชั่วโมงกลับ แบบ 3">
                                ${build24hHourOptions('16')}
                            </select>
                            <span class="font-bold text-slate-500">.</span>
                            <select id="f3_endTimeMin" onchange="sync24hTimeSelectToHidden('f3_endTime', 'f3_endTimeHour', 'f3_endTimeMin', '.'); renderForm3Preview();"
                                class="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer" aria-label="นาทีกลับ แบบ 3">
                                ${build24hMinuteOptions('30')}
                            </select>
                            <span class="text-slate-500 font-medium">น.</span>
                        </div>
                    </div>
                </div>

                <div class="pt-2 border-t border-slate-200 space-y-2">
                    <div class="font-heading font-bold text-slate-800">ความเห็นหัวหน้างานยานพาหนะ & ผู้ลงนาม</div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-0.5">เลือกรถยนต์ราชการ (เติมประเภท & ทะเบียนอัตโนมัติ)</label>
                        <select id="f3_vehicle" onchange="handleForm3VehiclePresetChange()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
                            <option value="รถตู้ 1 นง 8148 กรุงเทพมหานคร">รถตู้ 1 นง 8148 กรุงเทพมหานคร</option>
                            <option value="รถกระบะ 4กษ 7359 กรุงเทพมหานคร">รถกระบะ 4กษ 7359 กรุงเทพมหานคร</option>
                        </select>
                    </div>
                    <div class="grid grid-cols-12 gap-2">
                        <div class="col-span-4">
                            <label class="block font-semibold text-slate-700 mb-0.5">ประเภทรถ</label>
                            <select id="f3_vehicleType" onchange="handleForm3VehicleTypeOrPlateChange('type')" class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                                <option value="รถตู้">รถตู้</option>
                                <option value="รถกระบะ">รถกระบะ</option>
                                <option value="รถยนต์ส่วนกลาง">รถยนต์ส่วนกลาง</option>
                                <option value="รถเก๋ง">รถเก๋ง</option>
                                <option value="รถบรรทุก">รถบรรทุก</option>
                            </select>
                        </div>
                        <div class="col-span-8">
                            <label class="block font-semibold text-slate-700 mb-0.5">หมายเลขทะเบียน</label>
                            <select id="f3_vehiclePlate" onchange="handleForm3VehicleTypeOrPlateChange('plate')" class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                                <option value="1 นง 8148 กรุงเทพมหานคร">1 นง 8148 กรุงเทพมหานคร</option>
                                <option value="4กษ 7359 กรุงเทพมหานคร">4กษ 7359 กรุงเทพมหานคร</option>
                            </select>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-0.5">พนักงานขับรถ</label>
                            <select id="f3_driver" onchange="handleForm3DriverChange()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
                                <option value="นายธีราวัฒน์ อาสนะ">นายธีราวัฒน์ อาสนะ</option>
                                <option value="นายอัศวเทวินทร์ ไพบูลย์">นายอัศวเทวินทร์ ไพบูลย์</option>
                                <option value="นายปฏิพัทธ์ สอนสุภาพ">นายปฏิพัทธ์ สอนสุภาพ</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-0.5">ตำแหน่ง พขร.</label>
                            <input type="text" id="f3_driverPos" value="พนักงานบริการ" oninput="renderForm3Preview()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-0.5">ผู้อนุญาตใช้รถ</label>
                            <select id="f3_approver" onchange="handleForm3ApproverChange()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
                                <option value="นางสาวมัณฑิกา ประชากิจ">นางสาวมัณฑิกา ประชากิจ</option>
                                <option value="นางอรัญญา สมัครไทย">นางอรัญญา สมัครไทย</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-0.5">วันที่อนุญาตใช้รถ</label>
                            <input type="text" id="f3_approveDate" oninput="renderForm3Preview()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-0.5">ผู้สั่งจ่ายรถ</label>
                            <select id="f3_dispatcherName" onchange="handleForm3DispatcherChange()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
                                <option value="นางสาวมัณฑิกา ประชากิจ">นางสาวมัณฑิกา ประชากิจ</option>
                                <option value="นางอรัญญา สมัครไทย">นางอรัญญา สมัครไทย</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-0.5">ตำแหน่งผู้สั่งจ่ายรถ</label>
                            <input type="text" id="f3_dispatcherPos" value="นักวิชาการสาธารณสุขชำนาญการ" oninput="renderForm3Preview()" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
                        </div>
                    </div>

                    <!-- Inline Official Manager for Transfers / New Appointees -->
                    <div id="f3OfficialManagerSection" class="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-2">
                        <button type="button" onclick="toggleForm3OfficialManager()" class="w-full flex items-center justify-between text-[11px] font-heading font-bold text-slate-800">
                            <span><i class="fa-solid fa-user-plus text-moph-600 mr-1"></i> เพิ่ม / จัดการรายชื่อผู้สั่งจ่ายรถ &amp; ผู้อนุญาต (กรณีโยกย้าย)</span>
                            <i id="f3OfficialMgrChevron" class="fa-solid fa-chevron-down text-[10px]"></i>
                        </button>
                        <div id="f3OfficialManagerBox" class="hidden pt-2 border-t border-slate-200 space-y-2">
                            <div class="grid grid-cols-1 gap-1.5">
                                <input type="text" id="f3NewOfficialName" placeholder="ชื่อ-สกุล (เช่น นายสมชาย ใจดี)" class="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white">
                                <input type="text" id="f3NewOfficialPos" placeholder="ตำแหน่ง (เช่น นักวิชาการสาธารณสุขชำนาญการพิเศษ)" class="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white">
                                <label class="inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                                    <input type="checkbox" id="f3NewOfficialCanAct" checked class="w-3.5 h-3.5 rounded text-moph-600">
                                    <span>สามารถระบุ "ปฏิบัติราชการแทนผู้อำนวยการฯ" ได้</span>
                                </label>
                                <button type="button" onclick="addForm3Official()" class="w-full py-1.5 rounded-lg bg-moph-600 hover:bg-moph-700 text-white font-heading font-semibold text-[11px] shadow-xs transition">
                                    + เพิ่มรายชื่อเข้าตัวเลือกออนไลน์
                                </button>
                            </div>
                            <div id="f3OfficialsListBox" class="space-y-1 max-h-28 overflow-y-auto pt-1 border-t border-slate-200/80"></div>
                        </div>
                    </div>

                    <label class="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-700 pt-1">
                        <input type="checkbox" id="f3_actingChk" onchange="renderForm3Preview()" class="w-3.5 h-3.5 rounded text-moph-600">
                        <span>ระบุ "ปฏิบัติราชการแทนผู้อำนวยการฯ" ในช่องผู้อนุญาตใช้รถ</span>
                    </label>
                    <label id="f3_dispatcherActingWrap" class="inline-flex items-center gap-2 cursor-pointer text-xs text-moph-800 bg-moph-50/70 border border-moph-200 rounded-lg px-2.5 py-1.5 w-full">
                        <input type="checkbox" id="f3_dispatcherActingChk" onchange="renderForm3Preview()" class="w-3.5 h-3.5 rounded text-moph-600 shrink-0">
                        <span>ระบุ "ปฏิบัติราชการแทนผู้อำนวยการศูนย์สุขภาพจิตที่ 8" ในช่องผู้สั่งจ่ายรถ</span>
                    </label>
                    <label class="flex items-center gap-2 cursor-pointer text-xs font-semibold text-accent-700 bg-orange-50 border border-orange-200 rounded-lg px-2.5 py-1.5">
                        <input type="checkbox" id="f3_blankTemplateChk" onchange="renderForm3Preview()" class="w-3.5 h-3.5 rounded text-accent-600">
                        <span>แสดงเป็นแบบฟอร์มเปล่า (เส้นประสำหรับเขียนมือ)</span>
                    </label>
                </div>
            </div>

            <!-- Right Live A4 Official Sheet (Exact Replica of CarAskMemo_2.pdf) -->
            <div id="form3ScrollWrapper" class="flex-1 min-w-0 bg-slate-700/95 overflow-auto p-4 sm:p-6 flex flex-col items-center">
                <div id="form3PrintArea" class="a4-paper-sheet form3-pdf-sheet">
                    <div class="form3-pdf-container">
                        <!-- Top Right Form Code -->
                        <div style="text-align: right; font-size: 15pt; margin-bottom: 4px;" contenteditable="true">แบบ 3</div>

                        <!-- Centered Title (Exact match: NO Garuda emblem) -->
                        <div style="text-align: center; font-weight: bold; font-size: 16pt; margin-bottom: 10px;" contenteditable="true">
                            แบบขออนุญาตใช้รถส่วนกลาง
                        </div>

                        <!-- Right-Aligned Date Line -->
                        <div style="text-align: right; font-size: 15pt; margin-bottom: 6px;">
                            วันที่ <span id="p3_docDate" contenteditable="true" style="display: inline-block; min-width: 34mm; text-align: left;">&nbsp;</span>
                        </div>

                        <!-- Salutation -->
                        <div style="text-align: left; font-size: 15pt; margin-bottom: 6px;">
                            เรียน&nbsp;&nbsp;&nbsp;ผู้อำนวยการศูนย์สุขภาพจิตที่ 8
                        </div>

                        <!-- Body Line 1 (Indented): ข้าพเจ้า ........ ตำแหน่ง ........ -->
                        <table class="form3-pdf-table">
                            <tr>
                                <td style="width: 14mm;"></td>
                                <td class="form3-pdf-label" style="width: 15mm;">ข้าพเจ้า</td>
                                <td class="form3-pdf-dots-center" contenteditable="true" style="width: 62mm;" id="p3_requester">&nbsp;</td>
                                <td class="form3-pdf-label" style="width: 17mm; padding-left: 5px;">ตำแหน่ง</td>
                                <td class="form3-pdf-dots-center" contenteditable="true" style="width: 58mm;" id="p3_position">&nbsp;</td>
                            </tr>
                        </table>

                        <!-- Body Line 2: ขออนุญาตใช้รถราชการไปที่ ........ -->
                        <table class="form3-pdf-table">
                            <tr>
                                <td class="form3-pdf-label" style="width: 48mm;">ขออนุญาตใช้รถราชการไปที่</td>
                                <td class="form3-pdf-dots-left" contenteditable="true" style="width: 118mm;" id="p3_location">&nbsp;</td>
                            </tr>
                        </table>

                        <!-- Body Line 3: เพื่อ ........ ผู้โดยสาร ........ คน -->
                        <table class="form3-pdf-table">
                            <tr>
                                <td class="form3-pdf-label" style="width: 9mm;">เพื่อ</td>
                                <td class="form3-pdf-dots-left" contenteditable="true" style="width: 112mm;" id="p3_purpose">&nbsp;</td>
                                <td class="form3-pdf-label" style="width: 17mm; padding-left: 5px;">ผู้โดยสาร</td>
                                <td class="form3-pdf-dots-center" contenteditable="true" style="width: 18mm;" id="p3_passengers">1</td>
                                <td class="form3-pdf-label" style="width: 10mm; padding-left: 4px;">คน</td>
                            </tr>
                        </table>

                        <!-- Body Line 4: ในวันที่ ........ ถึงวันที่ ........ -->
                        <table class="form3-pdf-table">
                            <tr>
                                <td class="form3-pdf-label" style="width: 13mm;">ในวันที่</td>
                                <td class="form3-pdf-dots-center" contenteditable="true" style="width: 67mm;" id="p3_startDateTime">&nbsp;</td>
                                <td class="form3-pdf-label" style="width: 15mm; padding-left: 4px;">ถึงวันที่</td>
                                <td class="form3-pdf-dots-center" contenteditable="true" style="width: 71mm;" id="p3_endDateTime">&nbsp;</td>
                            </tr>
                        </table>

                        <!-- Body Line 5: โทรศัพท์ติดต่อกลับ ........ (short dotted underline like PDF) -->
                        <table class="form3-pdf-table" style="margin-bottom: 18px;">
                            <tr>
                                <td class="form3-pdf-label" style="width: 34mm;">โทรศัพท์ติดต่อกลับ</td>
                                <td class="form3-pdf-dots-left" contenteditable="true" style="width: 48mm;" id="p3_phone">&nbsp;</td>
                                <td style="width: 84mm;"></td>
                            </tr>
                        </table>

                        <!-- Right-Stacked Signature 1: ผู้ขอใช้รถ -->
                        <table style="width: 166mm; max-width: 166mm; border-collapse: collapse; table-layout: fixed; margin-bottom: 12px;">
                            <tr>
                                <td style="width: 66mm;"></td>
                                <td style="width: 100mm; vertical-align: top;">
                                    <table style="width: 100mm; border-collapse: collapse; table-layout: fixed; font-size: 15pt; line-height: 1.48;">
                                        <tr>
                                            <td style="width: 70mm; text-align: center; vertical-align: bottom; padding: 0;">.............................................</td>
                                            <td style="width: 30mm; text-align: left; vertical-align: bottom; padding: 0 0 0 6px; white-space: nowrap;">ผู้ขอใช้รถ</td>
                                        </tr>
                                        <tr>
                                            <td style="width: 70mm; text-align: center; vertical-align: top; padding: 3px 0 0 0;">
                                                <div style="white-space: nowrap;">(<span id="p3_requesterSign" contenteditable="true">&nbsp;</span>)</div>
                                                <div id="p3_requesterPosSign" contenteditable="true" style="white-space: nowrap; margin-top: 1px;">&nbsp;</div>
                                                <div id="p3_requesterDateSign" contenteditable="true" style="margin-top: 1px;">&nbsp;</div>
                                            </td>
                                            <td style="width: 30mm;"></td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                        </table>

                        <!-- Right-Stacked Signature 2: ผู้อนุญาตใช้รถ -->
                        <table style="width: 166mm; max-width: 166mm; border-collapse: collapse; table-layout: fixed; margin-bottom: 12px;">
                            <tr>
                                <td style="width: 66mm;"></td>
                                <td style="width: 100mm; vertical-align: top;">
                                    <table style="width: 100mm; border-collapse: collapse; table-layout: fixed; font-size: 15pt; line-height: 1.52;">
                                        <tr>
                                            <td style="width: 70mm; text-align: center; vertical-align: bottom; padding: 0;">.............................................</td>
                                            <td style="width: 30mm; text-align: left; vertical-align: bottom; padding: 0 0 0 6px; white-space: nowrap;">ผู้อนุญาตใช้รถ</td>
                                        </tr>
                                        <tr>
                                            <td style="width: 70mm; text-align: center; vertical-align: top; padding: 3px 0 0 0;">
                                                <div style="white-space: nowrap;">(<span id="p3_approverSign" contenteditable="true">นางสาวมัณฑิกา ประชากิจ</span>)</div>
                                                <div id="p3_approverPosSign" contenteditable="true" style="white-space: nowrap; margin-top: 1px;">นักวิชาการสาธารณสุขชำนาญการ</div>
                                                <div id="p3_actingLine" contenteditable="true" style="display: none; font-size: 13pt; white-space: nowrap; margin-top: 1px;">ปฏิบัติราชการแทนผู้อำนวยการศูนย์สุขภาพจิตที่ 8</div>
                                                <div id="p3_approveDate" contenteditable="true" style="margin-top: 1px;">&nbsp;</div>
                                            </td>
                                            <td style="width: 30mm;"></td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                        </table>

                        <!-- Underlined Bold Section Heading 1 -->
                        <div style="font-weight: bold; text-decoration: underline; font-size: 15pt; margin-bottom: 6px;" contenteditable="true">
                            ความเห็นของหัวหน้าฝ่ายบริหารทั่วไปหรือหัวหน้างานยานพาหนะ
                        </div>

                        <!-- Dispatcher Opinion Line 1 (Indented): เห็นควรให้ใช้รถส่วนกลางประเภทรถ .... หมายเลขทะเบียน .... -->
                        <table class="form3-pdf-table">
                            <tr>
                                <td style="width: 14mm;"></td>
                                <td class="form3-pdf-label" style="width: 58mm;">เห็นควรให้ใช้รถส่วนกลางประเภทรถ</td>
                                <td class="form3-pdf-dots-center" contenteditable="true" style="width: 24mm;" id="p3_vehicleType">รถตู้</td>
                                <td class="form3-pdf-label" style="width: 29mm; padding-left: 5px;">หมายเลขทะเบียน</td>
                                <td class="form3-pdf-dots-center" contenteditable="true" style="width: 41mm;" id="p3_vehiclePlate">1 นง 8148 กรุงเทพมหานคร</td>
                            </tr>
                        </table>

                        <!-- Dispatcher Opinion Line 2: โดยให้ .... เป็นพนักงานขับรถ -->
                        <table class="form3-pdf-table" style="margin-bottom: 14px;">
                            <tr>
                                <td class="form3-pdf-label" style="width: 13mm;">โดยให้</td>
                                <td class="form3-pdf-dots-center" contenteditable="true" style="width: 68mm;" id="p3_driver">&nbsp;</td>
                                <td class="form3-pdf-label" style="width: 85mm; padding-left: 6px;">เป็นพนักงานขับรถ</td>
                            </tr>
                        </table>

                        <!-- Underlined Bold Section Heading 2 -->
                        <div style="font-weight: bold; text-decoration: underline; font-size: 15pt; margin-bottom: 8px;" contenteditable="true">
                            ทราบ
                        </div>

                        <!-- Bottom 2-Column Signature Row (Driver Left & Vehicle Dispatcher Right, borderless, anti-wrap) -->
                        <table style="width: 166mm; max-width: 166mm; border-collapse: collapse; table-layout: fixed; font-size: 15pt; line-height: 1.52;">
                            <tr>
                                <!-- Left Column: พนักงานขับรถ -->
                                <td style="width: 81mm; vertical-align: top; padding: 0 2mm 0 0;">
                                    <table style="width: 79mm; border-collapse: collapse; table-layout: fixed;">
                                        <tr>
                                            <td style="width: 13mm; white-space: nowrap; vertical-align: bottom; padding: 0;">(ลงชื่อ)</td>
                                            <td style="width: 42mm; text-align: center; vertical-align: bottom; padding: 0;">........................................</td>
                                            <td style="width: 24mm; white-space: nowrap; vertical-align: bottom; padding: 0 0 0 4px;">พนักงานขับรถ</td>
                                        </tr>
                                        <tr>
                                            <td colspan="3" style="text-align: center; vertical-align: top; padding: 4px 10mm 0 3mm; line-height: 1.55;">
                                                <div style="white-space: nowrap;">(<span id="p3_driverSign" contenteditable="true">&nbsp;</span>)</div>
                                                <div id="p3_driverPosSign" contenteditable="true" style="white-space: nowrap; margin-top: 2px;">พนักงานบริการ</div>
                                            </td>
                                        </tr>
                                    </table>
                                </td>

                                <!-- Right Column: ผู้สั่งจ่ายรถ -->
                                <td style="width: 85mm; vertical-align: top; padding: 0 0 0 2mm;">
                                    <table style="width: 83mm; border-collapse: collapse; table-layout: fixed;">
                                        <tr>
                                            <td style="width: 13mm; white-space: nowrap; vertical-align: bottom; padding: 0;">(ลงชื่อ)</td>
                                            <td style="width: 46mm; text-align: center; vertical-align: bottom; padding: 0;">........................................</td>
                                            <td style="width: 24mm; white-space: nowrap; vertical-align: bottom; padding: 0 0 0 4px;">ผู้สั่งจ่ายรถ</td>
                                        </tr>
                                        <tr>
                                            <td colspan="3" style="text-align: center; vertical-align: top; padding: 4px 5mm 0 2mm; line-height: 1.55;">
                                                <div style="white-space: nowrap;">(<span id="p3_dispatcherSign" contenteditable="true">นางสาวมัณฑิกา ประชากิจ</span>)</div>
                                                <div id="p3_dispatcherPosSign" contenteditable="true" style="white-space: nowrap; margin-top: 2px;">นักวิชาการสาธารณสุขชำนาญการ</div>
                                                <div id="p3_dispatcherActingLine" contenteditable="true" style="display: none; margin-top: 2px; font-size: 12pt; white-space: nowrap;">ปฏิบัติราชการแทนผู้อำนวยการศูนย์สุขภาพจิตที่ 8</div>
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    </div>
`;
