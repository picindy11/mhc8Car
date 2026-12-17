export const modalsAdminHtml = `
    <!-- 1. Login & User Session Modal -->
    <div id="loginModal" class="fixed inset-0 z-50 hidden bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div class="bg-gradient-to-r from-moph-700 to-moph-600 px-5 py-3.5 flex items-center justify-between text-white">
                <h3 class="font-heading font-bold text-base flex items-center gap-2">
                    <i class="fa-solid fa-user-shield text-amber-300"></i> เข้าสู่ระบบงานยานพาหนะ ศูนย์สุขภาพจิตที่ 8
                </h3>
                <button type="button" onclick="closeModal('loginModal')" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>

            <div id="loggedInSessionView" class="hidden p-5 space-y-4">
                <div class="bg-moph-50 border border-moph-200 rounded-xl p-4 text-center space-y-1">
                    <div class="w-12 h-12 rounded-full bg-moph-600 text-white flex items-center justify-center mx-auto text-lg mb-2 shadow">
                        <i class="fa-solid fa-user-check"></i>
                    </div>
                    <div id="sessionDisplayName" class="font-heading font-bold text-base text-slate-800">-</div>
                    <div id="sessionDisplayPos" class="text-xs text-slate-600">-</div>
                    <div class="pt-1">
                        <span id="sessionDisplayRoleBadge" class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white text-moph-800 border border-moph-300">-</span>
                    </div>
                </div>

                <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 space-y-1">
                    <div class="font-bold text-slate-800"><i class="fa-solid fa-shield-halved text-moph-600"></i> ขอบเขตสิทธิ์การใช้งานของคุณ:</div>
                    <div id="sessionPermissionSummary" class="leading-relaxed text-slate-600"></div>
                </div>

                <div class="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-2">
                    <button type="button" onclick="toggleSelfPasswordBox()" class="w-full flex items-center justify-between text-xs font-heading font-bold text-amber-900">
                        <span><i class="fa-solid fa-key text-amber-600 mr-1"></i> เปลี่ยนรหัสผ่านส่วนตัวของฉัน</span>
                        <i id="selfPwdChevron" class="fa-solid fa-chevron-down text-[10px]"></i>
                    </button>
                    <div id="selfChangePasswordBox" class="hidden pt-2 border-t border-amber-200/80 space-y-2">
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[11px] font-semibold text-slate-700 mb-0.5">รหัสผ่านใหม่</label>
                                <input type="password" id="selfNewPwdInput" placeholder="กรอกรหัสผ่านใหม่"
                                    class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white focus:ring-2 focus:ring-moph-500 outline-none">
                            </div>
                            <div>
                                <label class="block text-[11px] font-semibold text-slate-700 mb-0.5">ยืนยันรหัสผ่านใหม่</label>
                                <input type="password" id="selfConfirmPwdInput" placeholder="กรอกอีกครั้ง"
                                    class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white focus:ring-2 focus:ring-moph-500 outline-none">
                            </div>
                        </div>
                        <div class="flex justify-end">
                            <button type="button" onclick="handleSelfChangePassword()" class="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-heading font-semibold shadow-xs transition">
                                บันทึกรหัสผ่านใหม่
                            </button>
                        </div>
                    </div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <button type="button" id="sessionManageUsersBtn" onclick="closeModal('loginModal'); openUserManagementModal();" class="hidden px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-amber-300 text-xs font-heading font-semibold flex items-center gap-1.5">
                        <i class="fa-solid fa-users-cog"></i> จัดการยูสเซอร์ & รหัสผ่าน
                    </button>
                    <div class="flex items-center gap-2 ml-auto">
                        <button type="button" onclick="closeModal('loginModal')" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 text-xs font-medium">ปิด</button>
                        <button type="button" onclick="handleLogout()" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-heading font-semibold flex items-center gap-1.5">
                            <i class="fa-solid fa-right-from-bracket"></i> ออกจากระบบ
                        </button>
                    </div>
                </div>
            </div>

            <form id="loginFormView" onsubmit="handleLoginSubmit(event)" class="p-5 space-y-4">
                <div>
                    <div class="flex items-center justify-between mb-1">
                        <label class="block text-xs font-bold text-slate-700">ชื่อผู้ใช้งาน / บุคลากร <span class="text-rose-500">*</span></label>
                        <button type="button" id="toggleLoginModeBtn" onclick="toggleLoginInputMode()" class="text-[11px] font-semibold text-moph-700 hover:underline">
                            <i class="fa-solid fa-keyboard mr-0.5"></i> พิมพ์ Username เอง
                        </button>
                    </div>

                    <div id="loginSelectWrapper">
                        <select id="loginUserSelect" onchange="handleLoginUserSelectChange()"
                            class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white font-medium focus:ring-2 focus:ring-moph-500 outline-none">
                        </select>
                    </div>

                    <div id="loginManualWrapper" class="hidden">
                        <input type="text" id="loginUsernameInput" list="loginUsersDatalist" autocomplete="username"
                            placeholder="พิมพ์ Username หรือชื่อ-สกุล"
                            class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:ring-2 focus:ring-moph-500 outline-none">
                        <datalist id="loginUsersDatalist"></datalist>
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">รหัสผ่าน (Password) <span class="text-rose-500">*</span></label>
                    <div class="relative">
                        <input type="password" id="loginPasswordInput" required autocomplete="current-password"
                            placeholder="กรอกรหัสผ่านของท่าน"
                            class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:ring-2 focus:ring-moph-500 outline-none pr-10">
                        <button type="button" onclick="toggleLoginPasswordVisibility()" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" title="แสดง/ซ่อนรหัสผ่าน">
                            <i id="loginEyeIcon" class="fa-solid fa-eye text-xs"></i>
                        </button>
                    </div>
                </div>

                <div class="flex items-center justify-between text-xs">
                    <label class="inline-flex items-center gap-2 cursor-pointer text-slate-700 font-medium">
                        <input type="checkbox" id="loginRememberChk" checked class="w-4 h-4 rounded text-moph-600 focus:ring-moph-500">
                        <span>จดจำการเข้าสู่ระบบในเครื่องนี้</span>
                    </label>
                </div>

                <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 flex items-start gap-2">
                    <i class="fa-solid fa-shield-halved text-moph-600 mt-0.5 shrink-0"></i>
                    <p class="leading-relaxed">
                        กรุณาเข้าสู่ระบบด้วยบัญชีผู้ใช้งานของท่านเพื่อบันทึกและติดตามสถานะการขอใช้รถยนต์ราชการ หากลืมรหัสผ่านหรือต้องการเปิดบัญชีใหม่ กรุณาติดต่อผู้ดูแลระบบงานยานพาหนะ ศูนย์สุขภาพจิตที่ 8
                    </p>
                </div>

                <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button type="button" onclick="closeModal('loginModal')" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 text-sm font-medium hover:bg-slate-50 transition">ยกเลิก</button>
                    <button type="submit" class="px-5 py-2 rounded-xl bg-moph-600 hover:bg-moph-700 text-white text-sm font-heading font-semibold shadow-sm transition flex items-center gap-1.5">
                        <i class="fa-solid fa-right-to-bracket"></i> เข้าสู่ระบบ
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- 1.5 Super Admin User Management Modal -->
    <div id="userManagementModal" class="fixed inset-0 z-50 hidden bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
        <div class="bg-white rounded-2xl max-w-6xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
            <div class="bg-slate-900 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-white shrink-0">
                <div class="flex items-center gap-2.5">
                    <div class="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                        <i class="fa-solid fa-users-cog text-lg"></i>
                    </div>
                    <div>
                        <h3 class="font-heading font-bold text-base">จัดการบัญชีผู้ใช้งาน กำหนดบทบาท และติ๊กสิทธิ์รายบุคคล (เฉพาะ Super Admin)</h3>
                        <p class="text-[11px] text-slate-300">กำหนด 4 บทบาท (Super Admin / หัวหน้างาน / พนักงานขับรถ / ผู้ใช้งาน) ประเภท พขร. (หลัก/สำรอง) และติ๊กสิทธิ์ 6 รายการต่อบุคคลได้</p>
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <button type="button" onclick="exportUserAccountsToExcel()" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-heading font-semibold shadow-sm transition flex items-center gap-1.5">
                        <i class="fa-solid fa-file-excel"></i> ดาวน์โหลด Excel ยูสเซอร์
                    </button>
                    <button type="button" onclick="closeModal('userManagementModal')" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            </div>

            <div class="p-4 bg-amber-50/70 border-b border-amber-200 shrink-0">
                <form onsubmit="addNewUserAccount(event)" class="space-y-2.5">
                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                        <div class="sm:col-span-3">
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">ชื่อ-สกุล / ชื่อแสดง</label>
                            <input type="text" id="newUsrDisplayName" required placeholder="เช่น นายสมชาย ใจดี" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white">
                        </div>
                        <div class="sm:col-span-2">
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">Username</label>
                            <input type="text" id="newUsrUsername" required placeholder="user01" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-mono">
                        </div>
                        <div class="sm:col-span-2">
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">Password</label>
                            <input type="text" id="newUsrPassword" required placeholder="รหัสผ่าน" class="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-mono">
                        </div>
                        <div class="sm:col-span-2">
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">บทบาท (Role)</label>
                            <select id="newUsrRole" onchange="onNewUserRolePresetChange()" class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white font-semibold">
                                <option value="user">ผู้ใช้งาน</option>
                                <option value="driver">พนักงานขับรถ</option>
                                <option value="vehicle_admin">หัวหน้างาน</option>
                                <option value="super_admin">Super Admin</option>
                            </select>
                        </div>
                        <div class="sm:col-span-2">
                            <label class="block text-[11px] font-bold text-slate-700 mb-0.5">ประเภท พขร.</label>
                            <select id="newUsrDriverType" class="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white">
                                <option value="none">ไม่ใช่ พขร.</option>
                                <option value="main">พขร. หลัก (ร่วมสุ่ม)</option>
                                <option value="reserve">พขร. สำรอง (ไม่ร่วมสุ่ม)</option>
                            </select>
                        </div>
                        <div class="sm:col-span-1">
                            <button type="submit" class="w-full py-1.5 px-2 bg-moph-600 hover:bg-moph-700 text-white rounded-lg text-xs font-heading font-semibold shadow-sm">
                                + เพิ่ม
                            </button>
                        </div>
                    </div>
                    <div class="flex flex-wrap items-center gap-3 bg-white/90 border border-amber-200 rounded-xl px-3 py-2 text-[11px]">
                        <span class="font-bold text-slate-700">กำหนดสิทธิ์รายคน:</span>
                        <label class="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" id="newUsrPerm_dispatch" class="rounded text-moph-600"> จัดรถ/คิว</label>
                        <label class="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" id="newUsrPerm_approve" class="rounded text-emerald-600"> อนุมัติคำขอ</label>
                        <label class="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" id="newUsrPerm_reports" class="rounded text-indigo-600"> รายงาน/บก.06/สรุปปี</label>
                        <label class="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" id="newUsrPerm_staff" class="rounded text-sky-600"> รายชื่อบุคลากร</label>
                        <label class="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" id="newUsrPerm_announcement" class="rounded text-amber-600"> ออกประกาศ</label>
                        <label class="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" id="newUsrPerm_drive" class="rounded text-teal-600"> ขับรถ (งานของฉัน)</label>
                    </div>
                </form>
            </div>

            <div class="overflow-auto flex-1 p-4">
                <table class="w-full text-left border-collapse text-xs min-w-[920px]">
                    <thead>
                        <tr class="bg-slate-100 text-slate-700 font-heading border-b border-slate-200">
                            <th class="py-2 px-2.5">ชื่อ-สกุล / ตำแหน่ง</th>
                            <th class="py-2 px-2.5">Username</th>
                            <th class="py-2 px-2.5">รหัสผ่าน (Password)</th>
                            <th class="py-2 px-2.5">บทบาท &amp; ประเภท พขร.</th>
                            <th class="py-2 px-2.5">ติ๊กสิทธิ์เฉพาะรายบุคคล</th>
                            <th class="py-2 px-2.5 text-center">บันทึก / ลบ</th>
                        </tr>
                    </thead>
                    <tbody id="userAccountsTableBody" class="divide-y divide-slate-100"></tbody>
                </table>
            </div>
        </div>
    </div>

    <!-- 2. Staff Directory Manager Modal -->
    <div id="staffDirectoryModal" class="fixed inset-0 z-50 hidden bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
            <div class="bg-slate-800 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-white shrink-0">
                <h3 class="font-heading font-bold text-base flex items-center gap-2">
                    <i class="fa-solid fa-users-gear text-amber-400"></i> ฐานข้อมูลรายชื่อบุคลากร ศูนย์สุขภาพจิตที่ 8
                </h3>
                <div class="flex items-center gap-2">
                    <button type="button" onclick="exportStaffAndUsersToExcel()" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-heading font-semibold shadow-sm transition flex items-center gap-1.5">
                        <i class="fa-solid fa-file-excel"></i> ดาวน์โหลดฐานข้อมูลบุคลากร (Excel)
                    </button>
                    <button type="button" onclick="closeModal('staffDirectoryModal')" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            </div>
            <div class="p-4 border-b border-slate-200 bg-slate-50 shrink-0">
                <form onsubmit="addNewStaffMember(event)" class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input type="text" id="newStaffName" required placeholder="คำนำหน้า ชื่อ-สกุล (เช่น นายสมชาย ใจดี)" class="sm:col-span-4 rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white">
                    <input type="text" id="newStaffPosition" required placeholder="ตำแหน่ง (เช่น นักวิชาการสาธารณสุขปฏิบัติการ)" class="sm:col-span-3 rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white">
                    <select id="newStaffGroup" class="sm:col-span-3 rounded-xl border border-slate-300 px-2.5 py-2 text-xs sm:text-sm bg-white">
                        <option value="กลุ่มงานอำนวยการ">กลุ่มงานอำนวยการ</option>
                        <option value="กลุ่มงานวิชาการสุขภาพจิต">กลุ่มงานวิชาการสุขภาพจิต</option>
                        <option value="กลุ่มงานบริการปรึกษาด้านสุขภาพจิต">กลุ่มงานบริการปรึกษาด้านสุขภาพจิต</option>
                        <option value="ผู้บริหาร">ผู้บริหาร</option>
                    </select>
                    <input type="text" id="newStaffUsername" placeholder="Username (ไม่บังคับ)" class="sm:col-span-2 rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-mono bg-white">
                    <div class="sm:col-span-12 flex items-center justify-between pt-1">
                        <span class="text-[11px] text-slate-500">ระบบจะสร้างบัญชีเข้าสู่ระบบให้บุคลากรใหม่โดยอัตโนมัติ</span>
                        <button type="submit" class="px-4 py-2 rounded-xl bg-moph-600 hover:bg-moph-700 text-white text-xs font-heading font-semibold shadow-sm transition flex items-center gap-1.5">
                            <i class="fa-solid fa-user-plus"></i> เพิ่มรายชื่อบุคลากร
                        </button>
                    </div>
                </form>
            </div>
            <div class="p-4 overflow-y-auto flex-1">
                <div id="staffDirectoryList" class="divide-y divide-slate-100 text-xs sm:text-sm"></div>
            </div>
        </div>
    </div>

    <!-- 3. Announcement Popup Modal -->
    <div id="announcementPopupModal" class="fixed inset-0 z-50 hidden bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div class="bg-gradient-to-r from-moph-700 to-moph-600 px-5 py-3.5 flex items-center justify-between text-white shrink-0">
                <div class="flex items-center gap-2">
                    <i class="fa-solid fa-bullhorn text-amber-300 text-lg"></i>
                    <h3 class="font-heading font-bold text-base">ประกาศแจ้งข่าวสารจากงานยานพาหนะ</h3>
                </div>
                <button type="button" onclick="acknowledgeAnnouncementPopup()" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div class="p-5 overflow-y-auto space-y-3">
                <h4 id="popupAnnTitle" class="font-heading font-bold text-lg text-slate-800 leading-snug"></h4>
                <p id="popupAnnBody" class="text-sm text-slate-600 whitespace-pre-line leading-relaxed"></p>
                <div id="popupAnnImageWrapper" class="hidden bg-slate-100 rounded-xl border border-slate-200 p-3 flex justify-center">
                    <img id="popupAnnImage" src="" alt="รูปภาพประกอบประกาศ" class="max-h-[55vh] w-auto object-contain rounded-lg shadow-xs">
                </div>
                <div id="popupAnnMeta" class="text-xs text-slate-400 pt-2 border-t border-slate-100"></div>
            </div>
            <div class="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
                <button type="button" onclick="acknowledgeAnnouncementPopup()" class="px-5 py-2 rounded-xl bg-moph-600 hover:bg-moph-700 text-white text-xs sm:text-sm font-heading font-semibold shadow-sm transition">
                    รับทราบประกาศ
                </button>
            </div>
        </div>
    </div>

    <!-- 4. Edit Announcement Modal -->
    <div id="editAnnouncementModal" class="fixed inset-0 z-50 hidden bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div class="bg-gradient-to-r from-accent-600 to-accent-500 px-5 py-3.5 flex items-center justify-between text-white shrink-0">
                <h3 class="font-heading font-bold text-base flex items-center gap-2">
                    <i class="fa-solid fa-pen-to-square"></i> แก้ไขประกาศงานยานพาหนะ
                </h3>
                <button type="button" onclick="closeModal('editAnnouncementModal')" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <form onsubmit="saveAnnouncement(event)" class="p-5 overflow-y-auto space-y-3.5 text-xs sm:text-sm">
                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">หัวข้อประกาศ <span class="text-rose-500">*</span></label>
                    <input type="text" id="editAnnTitleInput" required
                        class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-accent-500 outline-none">
                </div>
                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">รายละเอียดประกาศ <span class="text-rose-500">*</span></label>
                    <textarea id="editAnnBodyInput" rows="4" required
                        class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-accent-500 outline-none leading-relaxed"></textarea>
                </div>
                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">รูปภาพประกอบประกาศ (ถ้ามี)</label>
                    <input type="file" id="editAnnFileInput" accept="image/*" onchange="handleAnnouncementImageUpload(event)"
                        class="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-accent-50 file:text-accent-700 hover:file:bg-accent-100">
                    <div id="editAnnImageStatus" class="hidden"></div>
                    <div id="editAnnPreviewWrapper" class="hidden mt-2 relative bg-slate-100 rounded-xl border border-slate-200 p-2 flex flex-col items-center">
                        <img id="editAnnPreviewImg" src="" alt="ตัวอย่างรูปภาพประกาศ" class="max-h-44 w-auto object-contain rounded-lg">
                        <button type="button" onclick="removeAnnouncementImage()" class="mt-2 px-3 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold">
                            <i class="fa-solid fa-trash-can"></i> ลบรูปภาพนี้
                        </button>
                    </div>
                </div>
                <div class="bg-moph-50 border border-moph-200 rounded-xl p-3">
                    <label class="flex items-center gap-2 cursor-pointer text-xs font-semibold text-moph-900">
                        <input type="checkbox" id="editAnnActiveInput" checked class="w-4 h-4 rounded text-moph-600">
                        <span>เปิดแสดงป็อปอัพแจ้งเตือนอัตโนมัติเมื่อเปิดหน้าเว็บ</span>
                    </label>
                </div>
                <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
                    <button type="button" onclick="closeModal('editAnnouncementModal')" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 text-xs font-medium">ยกเลิก</button>
                    <button type="submit" id="saveAnnSubmitBtn" class="px-5 py-2 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-xs sm:text-sm font-heading font-semibold shadow-sm">
                        บันทึกประกาศ
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- 5. Telegram Bot Notification Settings Modal -->
    <div id="telegramSettingsModal" class="fixed inset-0 z-50 hidden bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div class="bg-gradient-to-r from-sky-700 to-sky-600 px-5 py-3.5 flex items-center justify-between text-white">
                <h3 class="font-heading font-bold text-base flex items-center gap-2">
                    <i class="fa-brands fa-telegram text-lg"></i> ตั้งค่าแจ้งเตือนผ่าน Telegram Bot
                </h3>
                <button type="button" onclick="closeModal('telegramSettingsModal')" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <form onsubmit="saveTelegramSettings(event)" class="p-5 space-y-4 text-xs sm:text-sm">
                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Telegram Bot Token (จาก @BotFather)</label>
                    <input type="text" id="tgBotTokenInput" placeholder="เช่น 7123456789:AAHxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                        class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono bg-white focus:ring-2 focus:ring-sky-500 outline-none">
                </div>
                <div>
                    <div class="flex items-center justify-between mb-1">
                        <label class="block text-xs font-bold text-slate-700">Chat ID / Group ID (คั่นด้วยจุลภาคหากมีหลายแชท)</label>
                        <button type="button" onclick="detectTelegramChatId()" class="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-semibold">
                            <i class="fa-solid fa-magnifying-glass"></i> ดึง Chat ID อัตโนมัติ
                        </button>
                    </div>
                    <input type="text" id="tgChatIdInput" placeholder="เช่น -1001234567890, 987654321"
                        class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono bg-white focus:ring-2 focus:ring-sky-500 outline-none">
                    <div id="tgDetectHint" class="text-[11px] text-slate-500 mt-1"></div>
                </div>
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
                    <label class="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                        <input type="checkbox" id="tgEnabledChk" class="w-4 h-4 rounded text-sky-600">
                        <span>เปิดใช้งานการส่งแจ้งเตือนอัตโนมัติเข้า Telegram</span>
                    </label>
                    <label class="flex items-center gap-2 cursor-pointer text-slate-700 pl-6">
                        <input type="checkbox" id="tgNotifyOnRequestChk" checked class="w-4 h-4 rounded text-sky-600">
                        <span>แจ้งเตือนเมื่อมีคำขอใช้รถยนต์ราชการรายการใหม่</span>
                    </label>
                    <label class="flex items-center gap-2 cursor-pointer text-slate-700 pl-6">
                        <input type="checkbox" id="tgNotifyOnApproveChk" checked class="w-4 h-4 rounded text-sky-600">
                        <span>แจ้งเตือนเมื่อผู้อนุมัติสั่งจ่ายรถและจัดพนักงานขับรถแล้ว</span>
                    </label>
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <button type="button" onclick="testTelegramNotification()" class="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-heading font-semibold">
                        <i class="fa-solid fa-paper-plane"></i> ทดสอบส่งข้อความ
                    </button>
                    <div class="flex items-center gap-2 ml-auto">
                        <button type="button" onclick="closeModal('telegramSettingsModal')" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 text-xs font-medium">ยกเลิก</button>
                        <button type="submit" class="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-heading font-semibold shadow-sm">
                            บันทึกการตั้งค่า
                        </button>
                    </div>
                </div>
            </form>
        </div>
    </div>

    <!-- 6. Fullscreen Monthly Calendar Modal -->
    <div id="fullscreenCalendarModal" class="fixed inset-0 z-50 hidden bg-slate-900/80 backdrop-blur-sm flex flex-col p-3 sm:p-5 overflow-hidden">
        <div class="bg-white rounded-2xl max-w-[1500px] w-full mx-auto flex-1 flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div class="bg-gradient-to-r from-moph-700 to-moph-600 px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-white shrink-0">
                <div class="flex items-center gap-2.5">
                    <i class="fa-regular fa-calendar-days text-xl text-amber-300"></i>
                    <div>
                        <h3 class="font-heading font-bold text-base sm:text-lg">ปฏิทินตารางการใช้รถยนต์ราชการประจำเดือน (เต็มจอ)</h3>
                        <p class="text-xs text-moph-100">คลิกที่วันที่เพื่อดูรายละเอียดภารกิจ พนักงานขับรถ และเวลาเดินทาง</p>
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <button type="button" onclick="changeDashboardMonth(-1); renderFullscreenCalendar();" class="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center">
                        <i class="fa-solid fa-chevron-left text-xs"></i>
                    </button>
                    <span id="fsCalendarMonthLabel" class="font-heading font-bold text-sm bg-white/15 px-3.5 py-1.5 rounded-xl min-w-[155px] text-center">
                        ธันวาคม พ.ศ. 2569
                    </span>
                    <button type="button" onclick="changeDashboardMonth(1); renderFullscreenCalendar();" class="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center">
                        <i class="fa-solid fa-chevron-right text-xs"></i>
                    </button>
                    <button type="button" onclick="resetToCurrentMonth(); renderFullscreenCalendar();" class="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold">
                        เดือนนี้
                    </button>
                    <button type="button" onclick="closeModal('fullscreenCalendarModal')" class="w-9 h-9 rounded-xl bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center ml-1">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            </div>
            <div class="p-4 flex-1 overflow-y-auto">
                <div class="grid grid-cols-7 gap-1.5 text-center text-xs sm:text-sm font-heading font-bold text-slate-600 pb-2 border-b border-slate-200">
                    <div class="text-rose-500">อาทิตย์</div>
                    <div>จันทร์</div><div>อังคาร</div><div>พุธ</div><div>พฤหัสบดี</div><div>ศุกร์</div>
                    <div class="text-indigo-500">เสาร์</div>
                </div>
                <div id="fsCalendarGrid" class="grid grid-cols-7 gap-1.5 mt-2"></div>
            </div>
        </div>
    </div>

    <!-- 7. Calendar Day Detail Modal -->
    <div id="calendarDayDetailModal" class="fixed inset-0 z-50 hidden bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
            <div class="bg-slate-800 px-5 py-3.5 flex items-center justify-between text-white shrink-0">
                <div>
                    <h3 id="calDayModalTitle" class="font-heading font-bold text-base">รายละเอียดงานไปราชการ</h3>
                    <p id="calDayModalSubtitle" class="text-xs text-slate-300"></p>
                </div>
                <button type="button" onclick="closeModal('calendarDayDetailModal')" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div id="calDayModalBody" class="p-4 overflow-y-auto space-y-3 bg-slate-50/60"></div>
            <div class="px-5 py-3 bg-white border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
                <button type="button" id="calDayFilterTableBtn" class="px-3.5 py-2 rounded-xl bg-moph-50 hover:bg-moph-100 text-moph-800 border border-moph-200 text-xs font-heading font-semibold">
                    <i class="fa-solid fa-filter"></i> กรองตารางคิวเฉพาะวันนี้
                </button>
                <button type="button" onclick="closeModal('calendarDayDetailModal')" class="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-heading font-semibold">
                    ปิดหน้าต่าง
                </button>
            </div>
        </div>
    </div>

    <!-- 8. Schedule Conflict Warning Modal -->
    <div id="conflictModal" class="fixed inset-0 z-50 hidden bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-lg w-full shadow-2xl border-2 border-rose-400 overflow-hidden">
            <div class="bg-rose-600 px-5 py-3.5 flex items-center justify-between text-white">
                <h3 class="font-heading font-bold text-base flex items-center gap-2">
                    <i class="fa-solid fa-triangle-exclamation animate-pulse"></i> แจ้งเตือน: พบคิวรถยนต์หรือคนขับซ้ำเวลา!
                </h3>
                <button type="button" onclick="closeModal('conflictModal')" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div class="p-5 space-y-3 text-xs sm:text-sm">
                <p class="text-slate-700 leading-relaxed">
                    ระบบตรวจพบว่า <strong>รถยนต์ราชการ</strong> หรือ <strong>พนักงานขับรถ</strong> ที่เลือกมีการใช้งานซ้อนทับในวันและช่วงเวลาเดียวกัน ดังรายการต่อไปนี้:
                </p>
                <div id="conflictDetailsList" class="space-y-2 max-h-56 overflow-y-auto bg-rose-50/70 p-2.5 rounded-xl border border-rose-200"></div>
                <div class="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button type="button" onclick="closeModal('conflictModal')" class="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-heading font-semibold">
                        กลับไปเปลี่ยนรถ / เวลา
                    </button>
                    <button type="button" onclick="forceSaveConflictingBooking()" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-heading font-semibold shadow-sm">
                        ยืนยันบันทึกและแจ้งเตือนผู้อนุมัติ
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- 9. Delete Confirmation Modal -->
    <div id="deleteConfirmModal" class="fixed inset-0 z-50 hidden bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div class="bg-rose-600 px-5 py-3.5 flex items-center justify-between text-white">
                <h3 class="font-heading font-bold text-base flex items-center gap-2">
                    <i class="fa-solid fa-trash-can"></i> ยืนยันการลบรายการ
                </h3>
                <button type="button" onclick="closeModal('deleteConfirmModal')" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div class="p-5 space-y-4">
                <p id="deleteConfirmDesc" class="text-sm text-slate-700 leading-relaxed">ต้องการลบรายการนี้ใช่หรือไม่?</p>
                <div class="flex justify-end gap-2">
                    <button type="button" onclick="closeModal('deleteConfirmModal')" class="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 text-xs sm:text-sm font-medium">ยกเลิก</button>
                    <button type="button" id="confirmDeleteActionBtn" class="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-heading font-semibold shadow-sm">
                        ยืนยันการลบ
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- 10. Driver "My Jobs" (งานของฉัน) Modal -->
    <div id="myJobsModal" class="fixed inset-0 z-50 hidden bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
        <div class="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div class="bg-gradient-to-r from-moph-800 to-teal-700 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-white shrink-0">
                <div class="flex items-center gap-2.5">
                    <div class="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                        <i class="fa-solid fa-steering-wheel text-amber-300 text-lg"></i>
                    </div>
                    <div>
                        <h3 class="font-heading font-bold text-base">งานของฉัน — ทริปที่ได้รับมอบหมาย</h3>
                        <p id="myJobsModalSubtitle" class="text-[11px] text-teal-100">ดูตารางเดินทาง บันทึกเลขไมล์ แนบบิลน้ำมัน และปิดงานเมื่อกลับถึงศูนย์</p>
                    </div>
                </div>
                <button type="button" onclick="closeModal('myJobsModal')" class="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>

            <div class="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div class="inline-flex bg-white p-1 rounded-xl border border-slate-200 text-xs font-heading font-semibold">
                    <button type="button" id="myJobsTab_active" onclick="switchMyJobsFilter('active')" class="px-3 py-1.5 rounded-lg bg-moph-600 text-white shadow-xs transition">
                        รอดำเนินการ / อนุมัติแล้ว
                    </button>
                    <button type="button" id="myJobsTab_completed" onclick="switchMyJobsFilter('completed')" class="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-50 transition">
                        ปิดงานแล้ว
                    </button>
                    <button type="button" id="myJobsTab_all" onclick="switchMyJobsFilter('all')" class="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-50 transition">
                        ทั้งหมด
                    </button>
                </div>

                <div id="myJobsDriverFilterWrap" class="hidden flex items-center gap-2 text-xs">
                    <label class="font-semibold text-slate-600">ดูงานของ พขร.:</label>
                    <select id="myJobsDriverFilter" onchange="renderMyJobsModalContent()" class="rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white font-semibold text-slate-700">
                        <option value="all">พนักงานขับรถทุกคน</option>
                    </select>
                </div>
            </div>

            <div id="myJobsAdvisoryPanel" class="hidden border-b border-teal-200 bg-teal-50/70 p-4 space-y-3 shrink-0 max-h-[45vh] overflow-y-auto">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                        <span class="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center text-xs shrink-0">
                            <i class="fa-solid fa-route"></i>
                        </span>
                        <div>
                            <h4 class="font-heading font-bold text-xs sm:text-sm text-teal-950">ไกด์แนะนำเส้นทาง &amp; เหตุการณ์วันเดินทาง (สำหรับ พขร.)</h4>
                            <p id="modalAdvMetaLabel" class="text-[11px] text-teal-700">ข่าวจราจร อุบัติเหตุ ทางปิด/ซ่อมถนน น้ำท่วม และสภาพอากาศปลายทาง</p>
                        </div>
                    </div>
                    <button type="button" onclick="toggleModalAdvisoryPanel(false)" class="px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-slate-600 hover:text-slate-900 text-xs font-medium">
                        <i class="fa-solid fa-chevron-up"></i> ย่อ/ปิด
                    </button>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                    <div class="sm:col-span-6">
                        <label for="modalAdvDestInput" class="block text-[11px] font-semibold text-slate-600 mb-0.5">สถานที่ปลายทาง</label>
                        <input type="text" id="modalAdvDestInput" placeholder="เช่น รพ.เลย จังหวัดเลย"
                            class="w-full rounded-xl border border-teal-200 px-3 py-1.5 text-xs bg-white focus:ring-2 focus:ring-teal-500 outline-none">
                    </div>
                    <div class="sm:col-span-3">
                        <label for="modalAdvDateInput" class="block text-[11px] font-semibold text-slate-600 mb-0.5">วันที่เดินทาง</label>
                        <input type="date" id="modalAdvDateInput"
                            class="w-full rounded-xl border border-teal-200 px-2.5 py-1.5 text-xs bg-white focus:ring-2 focus:ring-teal-500 outline-none">
                    </div>
                    <div class="sm:col-span-3">
                        <button type="button" id="modalAdvCheckBtn" onclick="runDriverAdvisorySearch('modal')"
                            class="w-full py-1.5 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-heading font-semibold shadow-xs transition flex items-center justify-center gap-1.5">
                            <i class="fa-solid fa-magnifying-glass-location"></i> เช็กเหตุการณ์เส้นทาง
                        </button>
                    </div>
                </div>

                <div id="modalAdvResultBox" class="bg-white border border-teal-200 rounded-xl p-3 text-xs text-slate-600">
                    กดปุ่ม <strong>"เช็กเส้นทาง &amp; เหตุการณ์"</strong> บนทริปด้านล่างเพื่อดูคำแนะนำการเดินทางค่ะ
                </div>
            </div>

            <div id="myJobsListContainer" class="p-4 overflow-y-auto flex-1 space-y-3 bg-slate-50/50"></div>
        </div>
    </div>
`;
