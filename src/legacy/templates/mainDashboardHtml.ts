import { build24hHourOptions, build24hMinuteOptions } from './timeSelectHelpers';

export const mainDashboardHtml = `
    <!-- ==================== TOP NAVBAR ==================== -->
    <header class="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-30 shadow-sm no-print">
        <div class="max-w-[1600px] mx-auto px-3 sm:px-4 py-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
            <!-- Brand & Title -->
            <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-10 h-10 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shadow-xs shrink-0">
                    <img src="/assets/aistudio/LOGO_02e4b46a.jpg" alt="ตราสัญลักษณ์ศูนย์สุขภาพจิตที่ 8 อุดรธานี" referrerpolicy="no-referrer" class="w-full h-full object-contain p-0.5">
                </div>
                <div class="min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                        <h1 class="font-heading font-bold text-sm sm:text-base text-slate-800 leading-tight truncate">
                            ระบบงานยานพาหนะ &amp; ตารางไปราชการ
                        </h1>
                        <button type="button" id="dbStatusBadge" onclick="handleCloudSyncBadgeClick()" title="คลิกเพื่อเชื่อมต่อหรือตรวจสอบสถานะซิงก์ออนไลน์เรียลไทม์"
                            class="px-2.5 py-0.5 text-[11px] font-medium bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-full flex items-center gap-1.5 shrink-0 transition cursor-pointer">
                            <span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span> กำลังตรวจสอบระบบออนไลน์...
                        </button>
                    </div>
                    <p class="text-[11px] text-slate-500 truncate">ศูนย์สุขภาพจิตที่ 8 อุดรธานี • กรมสุขภาพจิต กระทรวงสาธารณสุข</p>
                </div>
            </div>

            <!-- Right Controls: Live Clock, Notification Bell, Admin Settings Shortcuts & Operator Auth -->
            <div class="flex items-center gap-1.5 flex-wrap xl:flex-nowrap ml-auto">
                <div class="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-right hidden 2xl:block shrink-0">
                    <div id="liveDate" class="text-[11px] text-slate-500 font-medium leading-tight">วันพฤหัสบดีที่ 3 ธันวาคม พ.ศ. 2569</div>
                    <div id="liveClock" class="text-xs font-heading font-bold text-moph-700 tracking-wide leading-tight tabular-nums">09:46:00 น.</div>
                </div>

                <!-- In-App Approval Notification Bell -->
                <div class="relative shrink-0">
                    <button type="button" onclick="toggleNotificationDrawer()" id="notifBellBtn" title="การแจ้งเตือนคำขอใช้รถรออนุมัติ / งานของฉัน"
                        class="relative w-9 h-9 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-slate-700 flex items-center justify-center transition shadow-sm">
                        <i class="fa-solid fa-bell text-sm"></i>
                        <span id="notifBadgeCount" class="hidden absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-heading font-bold flex items-center justify-center shadow animate-bounce tabular-nums">
                            0
                        </span>
                    </button>

                    <!-- Notification Dropdown Panel -->
                    <div id="notifDropdownPanel" class="hidden absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
                        <div class="bg-slate-800 text-white px-4 py-2.5 flex items-center justify-between">
                            <span class="font-heading font-bold text-xs sm:text-sm flex items-center gap-1.5">
                                <i class="fa-solid fa-bell text-amber-400"></i> แจ้งเตือนคำขอใช้รถ &amp; คิวงาน
                            </span>
                            <button type="button" onclick="toggleNotificationDrawer(false)" class="text-slate-400 hover:text-white text-xs">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                        <div id="notifDropdownList" class="max-h-80 overflow-y-auto divide-y divide-slate-100 text-xs"></div>
                    </div>
                </div>

                <!-- Telegram Bot Settings Button (Super Admin Only) -->
                <button type="button" onclick="openTelegramSettingsModal()" id="telegramHeaderBtn" title="ตั้งค่าแจ้งเตือนผ่าน Telegram"
                    class="hidden flex items-center gap-1.5 bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 rounded-xl px-2.5 py-2 text-xs font-heading font-semibold transition shadow-sm shrink-0">
                    <i class="fa-brands fa-telegram text-sky-600 text-sm"></i>
                    <span class="hidden md:inline">Telegram</span>
                    <span id="telegramStatusDot" class="w-2 h-2 rounded-full bg-slate-400"></span>
                </button>

                <!-- Admin User Management Button (Super Admin Only) -->
                <button type="button" onclick="openUserManagementModal()" id="superAdminUsersBtn" class="hidden px-2.5 py-2 bg-slate-800 hover:bg-slate-900 text-amber-300 border border-slate-700 rounded-xl text-xs font-heading font-semibold shadow-sm transition flex items-center gap-1 shrink-0 whitespace-nowrap">
                    <i class="fa-solid fa-users-cog"></i> จัดการบัญชี
                </button>

                <!-- Operator & Role Switcher / Login Button -->
                <button type="button" onclick="openLoginModal()" id="operatorAuthBtn" class="flex items-center gap-2 bg-amber-50 hover:bg-amber-100/80 border border-amber-200 rounded-xl px-2.5 py-1 text-left transition shadow-sm shrink-0">
                    <div id="operatorAvatarCircle" class="w-6 h-6 rounded-full bg-slate-500 text-white flex items-center justify-center text-[11px] shrink-0">
                        <i class="fa-solid fa-lock"></i>
                    </div>
                    <div>
                        <div class="flex items-center gap-1">
                            <span class="text-[9px] font-semibold text-accent-700 uppercase leading-none">ผู้ใช้งาน</span>
                            <span id="currentRoleBadge" class="px-1 py-0.5 text-[9px] font-bold rounded bg-white text-slate-700 border border-amber-200 leading-none">
                                ยังไม่เข้าสู่ระบบ
                            </span>
                        </div>
                        <div id="currentOperatorDisplay" class="text-xs font-heading font-bold text-slate-800 leading-tight mt-0.5 whitespace-nowrap">
                            คลิกเข้าสู่ระบบ <i class="fa-solid fa-right-to-bracket text-[10px] text-accent-600 ml-0.5"></i>
                        </div>
                    </div>
                </button>
            </div>
        </div>

        <!-- Secondary Clean Navigation Bar (Room-Based & Role-Aware) -->
        <nav id="mainRoleNavBar" class="border-t border-slate-100 bg-white/90">
            <div class="max-w-[1600px] mx-auto px-3 sm:px-4 flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
                <div class="flex items-center flex-wrap gap-1 sm:gap-2 py-1">
                    <button type="button" id="navRoomHomeBtn" onclick="switchDashboardRoom('home')"
                        class="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-heading font-bold text-moph-700 border-b-2 border-moph-600 bg-moph-50/70 flex items-center gap-1.5 shrink-0 whitespace-nowrap transition">
                        <i class="fa-solid fa-house"></i> หน้าหลัก
                    </button>

                    <button type="button" id="navMyJobsBtn" onclick="openMyJobsModal()"
                        class="hidden px-3 py-1.5 rounded-lg text-xs sm:text-sm font-heading font-semibold text-slate-600 hover:text-moph-700 hover:bg-slate-50 flex items-center gap-1.5 shrink-0 whitespace-nowrap transition">
                        <i class="fa-solid fa-steering-wheel text-amber-600"></i> งานของฉัน
                        <span id="navMyJobsBadge" class="hidden px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold leading-none tabular-nums">0</span>
                    </button>

                    <button type="button" id="navRoomBookingBtn" onclick="switchDashboardRoom('booking')"
                        class="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-heading font-semibold text-slate-600 hover:text-moph-700 hover:bg-slate-50 flex items-center gap-1.5 shrink-0 whitespace-nowrap transition">
                        <i class="fa-solid fa-gas-pump text-slate-500"></i> คำนวณน้ำมัน &amp; ขอใช้รถ
                    </button>

                    <button type="button" id="navRoomStatsBtn" onclick="switchDashboardRoom('stats')"
                        class="hidden px-3 py-1.5 rounded-lg text-xs sm:text-sm font-heading font-semibold text-slate-600 hover:text-moph-700 hover:bg-slate-50 flex items-center gap-1.5 shrink-0 whitespace-nowrap transition">
                        <i class="fa-solid fa-chart-pie text-slate-500"></i> สถิติการใช้รถ
                    </button>

                    <!-- Documents Dropdown -->
                    <div id="navDocsDropdownWrap" class="relative shrink-0">
                        <button type="button" onclick="toggleHeaderDropdown('navDocsMenu')"
                            class="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-heading font-semibold text-slate-600 hover:text-moph-700 hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap transition">
                            <i class="fa-solid fa-folder-open text-slate-500"></i> เอกสาร
                            <i class="fa-solid fa-chevron-down text-[10px] text-slate-400"></i>
                        </button>
                        <div id="navDocsMenu" class="hidden absolute left-0 top-full mt-1.5 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-xs">
                            <button type="button" id="navDocForm3Btn" onclick="toggleHeaderDropdown(null); openForm3Modal('');"
                                class="w-full px-3.5 py-2 text-left hover:bg-moph-50 text-slate-700 font-medium flex items-center gap-2">
                                <i class="fa-solid fa-file-lines text-moph-600 w-4"></i> ใบขออนุญาตใช้รถ (แบบ 3)
                            </button>
                            <button type="button" id="navDocLogbookBtn" onclick="toggleHeaderDropdown(null); openVehicleLogbookModal('', 'bk06');"
                                class="w-full px-3.5 py-2 text-left hover:bg-amber-50 text-slate-700 font-medium flex items-center gap-2">
                                <i class="fa-solid fa-gauge-high text-accent-600 w-4"></i> บันทึกไมล์ / น้ำมัน &amp; บก. 06
                            </button>
                            <button type="button" id="navDocForm4Btn" onclick="toggleHeaderDropdown(null); openForm4Modal('');"
                                class="w-full px-3.5 py-2 text-left hover:bg-indigo-50 text-slate-700 font-medium flex items-center gap-2">
                                <i class="fa-solid fa-book-open text-indigo-600 w-4"></i> บันทึกการใช้รถ (แบบ 4)
                            </button>
                            <button type="button" id="navDocAnnualBtn" onclick="toggleHeaderDropdown(null); openAnnualSummaryModal();"
                                class="w-full px-3.5 py-2 text-left hover:bg-emerald-50 text-emerald-800 font-semibold border-t border-slate-100 mt-1 pt-2 flex items-center gap-2">
                                <i class="fa-solid fa-file-contract text-emerald-700 w-4"></i> สรุปประจำปีงบประมาณ
                            </button>
                        </div>
                    </div>

                    <!-- Settings Dropdown -->
                    <div id="navSettingsDropdownWrap" class="hidden relative shrink-0">
                        <button type="button" onclick="toggleHeaderDropdown('navSettingsMenu')"
                            class="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-heading font-semibold text-slate-600 hover:text-moph-700 hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap transition">
                            <i class="fa-solid fa-gear text-slate-500"></i> ตั้งค่า
                            <i class="fa-solid fa-chevron-down text-[10px] text-slate-400"></i>
                        </button>
                        <div id="navSettingsMenu" class="hidden absolute left-0 top-full mt-1.5 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-xs">
                            <button type="button" id="navSetStaffBtn" onclick="toggleHeaderDropdown(null); openStaffDirectoryModal();"
                                class="w-full px-3.5 py-2 text-left hover:bg-slate-50 text-slate-700 font-medium flex items-center gap-2">
                                <i class="fa-solid fa-users-gear text-moph-600 w-4"></i> รายชื่อบุคลากร / ผู้มีอำนาจ
                            </button>
                            <button type="button" id="navSetTelegramBtn" onclick="toggleHeaderDropdown(null); openTelegramSettingsModal();"
                                class="hidden w-full px-3.5 py-2 text-left hover:bg-sky-50 text-sky-800 font-medium flex items-center gap-2">
                                <i class="fa-brands fa-telegram text-sky-600 w-4"></i> แจ้งเตือน Telegram Bot
                            </button>
                            <button type="button" id="navSetUsersBtn" onclick="toggleHeaderDropdown(null); openUserManagementModal();"
                                class="hidden w-full px-3.5 py-2 text-left hover:bg-amber-50 text-slate-800 font-semibold border-t border-slate-100 mt-1 pt-2 flex items-center gap-2">
                                <i class="fa-solid fa-users-cog text-amber-600 w-4"></i> จัดการบัญชีและกำหนดบทบาท
                            </button>
                        </div>
                    </div>
                </div>

                <button type="button" id="navQuickBookingBtn" onclick="switchDashboardRoom('booking', true)"
                    class="px-3.5 py-1.5 rounded-xl bg-moph-600 hover:bg-moph-700 text-white text-xs sm:text-sm font-heading font-semibold shadow-sm transition flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                    <i class="fa-solid fa-plus"></i> ขอใช้รถใหม่
                </button>
            </div>
        </nav>
    </header>

    <!-- Cloud Real-time Sync Connection Bar (only shown if Google Sync has not been connected yet on this device) -->
    <div id="cloudAuthPromptBanner" class="hidden bg-gradient-to-r from-sky-700 to-moph-700 text-white px-4 py-2 text-xs shadow-sm no-print">
        <div class="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
                <i class="fa-solid fa-cloud-arrow-up text-amber-300 text-sm shrink-0"></i>
                <span>
                    <strong>ระบบออนไลน์เรียลไทม์ทุกเครื่อง:</strong> กดเชื่อมต่อบัญชี Google เพียงครั้งเดียวในเครื่องนี้ เพื่อให้ข้อมูลคิวรถ ใบขอรถ และเลขไมล์ซิงก์ตรงกันทันทีทุกคนทุกเครื่อง
                </span>
            </div>
            <button type="button" onclick="triggerCloudGoogleSignIn()"
                class="px-3.5 py-1.5 rounded-xl bg-white text-moph-800 hover:bg-amber-50 font-heading font-bold text-xs shadow transition flex items-center gap-1.5 shrink-0">
                <i class="fa-brands fa-google text-rose-500"></i> เชื่อมต่อออนไลน์เรียลไทม์ (Google)
            </button>
        </div>
    </div>

    <!-- ==================== MAIN ROOM-BASED WORKSPACE ==================== -->
    <main class="flex-1 max-w-[1660px] w-full mx-auto p-3 sm:p-4 lg:p-5 space-y-5">

        <!-- ROOM 1: หน้าหลัก (เฉพาะปฏิทิน + ประกาศ + ระบบแจ้งเตือนใครทำอะไรบ้าง + ไกด์เส้นทาง พขร.) -->
        <section id="roomHome" class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start no-print">
            <!-- คอลัมน์ซ้าย: ปฏิทินภาพรวม + ไกด์แนะนำเส้นทางสำหรับคนขับ (8 cols) -->
            <div class="lg:col-span-8 flex flex-col gap-5">
            <div id="calendarCardContainer" class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div class="flex items-center gap-2.5">
                        <div class="w-9 h-9 rounded-xl bg-moph-50 border border-moph-200 text-moph-700 flex items-center justify-center shrink-0">
                            <i class="fa-regular fa-calendar-days text-base"></i>
                        </div>
                        <div>
                            <h2 class="font-heading font-bold text-sm sm:text-base text-slate-800">ปฏิทินภาพรวมการใช้รถประจำเดือน</h2>
                            <p class="text-xs text-slate-500">กดที่วันที่มีรายการเพื่อดูรายละเอียด หรือสลับไปยังห้องขอใช้รถได้ทันที</p>
                        </div>
                    </div>

                    <div class="flex items-center gap-1.5 flex-wrap">
                        <button type="button" onclick="changeDashboardMonth(-1)" class="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-600 transition" title="เดือนก่อนหน้า">
                            <i class="fa-solid fa-chevron-left text-xs"></i>
                        </button>
                        <span id="homeCalendarMonthLabel" class="font-heading font-bold text-xs sm:text-sm text-moph-800 bg-moph-50 border border-moph-200 px-3 py-1.5 rounded-xl min-w-[140px] text-center tabular-nums">
                            ธันวาคม พ.ศ. 2569
                        </span>
                        <button type="button" onclick="changeDashboardMonth(1)" class="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-600 transition" title="เดือนถัดไป">
                            <i class="fa-solid fa-chevron-right text-xs"></i>
                        </button>
                        <button type="button" onclick="resetToCurrentMonth()" class="px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition whitespace-nowrap">
                            เดือนนี้
                        </button>
                    </div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-100 text-xs">
                    <div class="flex items-center gap-3 flex-wrap">
                        <span class="flex items-center gap-1.5 text-slate-700 font-medium">
                            <span class="w-2.5 h-2.5 rounded-full bg-accent-500"></span> รถตู้ 1 นง 8148
                        </span>
                        <span class="flex items-center gap-1.5 text-slate-700 font-medium">
                            <span class="w-2.5 h-2.5 rounded-full bg-moph-600"></span> รถกระบะ 4กษ 7359
                        </span>
                    </div>
                    <div class="flex items-center gap-2 flex-wrap">
                        <button type="button" onclick="openFullscreenCalendarModal()"
                            class="px-2.5 py-1 bg-moph-600 hover:bg-moph-700 text-white rounded-lg text-[11px] font-heading font-semibold shadow-sm transition flex items-center gap-1 whitespace-nowrap">
                            <i class="fa-solid fa-expand"></i> ขยายเต็มจอ (ให้คนขับทราบ)
                        </button>
                        <button type="button" id="clearDateFilterBtn" onclick="clearSelectedDateFilter()" class="hidden px-2 py-1 bg-slate-800 text-white rounded-lg text-[11px] font-medium whitespace-nowrap">
                            แสดงทั้งเดือน <i class="fa-solid fa-xmark ml-0.5"></i>
                        </button>
                    </div>
                </div>

                <div class="grid grid-cols-7 gap-1 text-center text-xs font-heading font-semibold text-slate-500 pb-1.5 border-b border-slate-100">
                    <div class="text-rose-500">อา.</div>
                    <div>จ.</div>
                    <div>อ.</div>
                    <div>พ.</div>
                    <div>พฤ.</div>
                    <div>ศ.</div>
                    <div class="text-indigo-500">ส.</div>
                </div>

                <div id="calendarGrid" class="grid grid-cols-7 gap-1 mt-1.5"></div>
            </div>

            <!-- รายงานเหตุการณ์ จราจร อุบัติเหตุ และราคาน้ำมันวันนี้ (อัตโนมัติสำหรับ พขร./หัวหน้างาน/Admin) -->
            <div id="driverHomeAdvisoryCard" class="hidden bg-white rounded-2xl border border-teal-200 shadow-sm overflow-hidden">
                <div class="bg-gradient-to-r from-teal-700 to-moph-700 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-white">
                    <div class="flex items-center gap-2.5">
                        <div class="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                            <i class="fa-solid fa-tower-broadcast text-amber-300"></i>
                        </div>
                        <div>
                            <h2 class="font-heading font-bold text-sm sm:text-base leading-tight">
                                รายงานเหตุการณ์ จราจร อุบัติเหตุ &amp; ราคาน้ำมันวันนี้ (อัตโนมัติ)
                            </h2>
                            <p class="text-[11px] text-teal-100">
                                อัปเดตสภาพจราจร อุบัติเหตุ ทางปิด ข่าวราคาน้ำมันขึ้น–ลง และอากาศวันนี้ทันที หรือตรวจเฉพาะเส้นทางได้ด้านล่าง
                            </p>
                        </div>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" id="homeAdvRefreshDailyBtn" onclick="loadDailyDriverBriefing(true)"
                            class="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-heading font-semibold transition flex items-center gap-1.5">
                            <i class="fa-solid fa-rotate"></i> อัปเดตวันนี้
                        </button>
                        <button type="button" onclick="openMyJobsModal()"
                            class="px-3 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-white text-xs font-heading font-semibold transition flex items-center gap-1.5">
                            <i class="fa-solid fa-steering-wheel text-amber-300"></i> งานของฉัน
                        </button>
                    </div>
                </div>

                <div class="p-4 space-y-3">
                    <div id="homeAdvResultBox" class="bg-slate-50/80 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600">
                        <div class="p-3 text-center text-teal-800 space-y-1">
                            <i class="fa-solid fa-spinner fa-spin text-teal-600 text-base"></i>
                            <div class="font-heading font-semibold">กำลังโหลดรายงานสภาพจราจร อุบัติเหตุ และข่าวราคาน้ำมันวันนี้...</div>
                        </div>
                    </div>

                    <div class="pt-2 border-t border-slate-100 space-y-2">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-[11px] font-heading font-bold text-teal-800 flex items-center gap-1.5">
                                <i class="fa-solid fa-route"></i> ตรวจสอบเฉพาะทริปงาน หรือปลายทางอื่นเพิ่มเติม
                            </span>
                            <button type="button" id="homeAdvBackDailyBtn" onclick="resetHomeAdvisoryToDaily()"
                                class="hidden px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition">
                                <i class="fa-solid fa-arrow-rotate-left"></i> กลับดูรายงานวันนี้
                            </button>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                            <div class="sm:col-span-4">
                                <label for="homeAdvTripSelect" class="block text-[11px] font-semibold text-slate-600 mb-1">เลือกจากทริปงานที่ได้รับ</label>
                                <select id="homeAdvTripSelect" onchange="handleAdvisoryTripPresetChange('home')"
                                    class="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-slate-50 focus:bg-white focus:ring-2 focus:ring-teal-500 outline-none font-medium">
                                    <option value="">-- กำหนดปลายทาง/วันที่เอง --</option>
                                </select>
                            </div>
                            <div class="sm:col-span-4">
                                <label for="homeAdvDestInput" class="block text-[11px] font-semibold text-slate-600 mb-1">สถานที่ปลายทาง <span class="text-rose-500">*</span></label>
                                <input type="text" id="homeAdvDestInput" placeholder="เช่น รพ.เลย จังหวัดเลย"
                                    class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-teal-500 outline-none">
                            </div>
                            <div class="sm:col-span-2">
                                <label for="homeAdvDateInput" class="block text-[11px] font-semibold text-slate-600 mb-1">วันที่เดินทาง <span class="text-rose-500">*</span></label>
                                <input type="date" id="homeAdvDateInput"
                                    class="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs focus:ring-2 focus:ring-teal-500 outline-none">
                            </div>
                            <div class="sm:col-span-2">
                                <button type="button" id="homeAdvCheckBtn" onclick="runDriverAdvisorySearch('home')"
                                    class="w-full py-2 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-heading font-semibold shadow-sm transition flex items-center justify-center gap-1.5 whitespace-nowrap">
                                    <i class="fa-solid fa-magnifying-glass-location"></i> เช็กเส้นทาง
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            </div>

            <!-- ประกาศ + ระบบแจ้งเตือนใครทำอะไรบ้าง (4 cols) -->
            <div class="lg:col-span-4 flex flex-col gap-5">
                <!-- ประกาศจากงานยานพาหนะ -->
                <div id="announcementCard" class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div class="bg-gradient-to-r from-moph-700 to-moph-600 px-4 py-3 flex items-center justify-between text-white">
                        <div class="flex items-center gap-2">
                            <i class="fa-solid fa-bullhorn text-amber-300"></i>
                            <h2 class="font-heading font-semibold text-sm sm:text-base">ประกาศจากงานยานพาหนะ</h2>
                        </div>
                        <div class="flex items-center gap-1.5">
                            <button type="button" onclick="openAnnouncementPopup()" title="ดูป็อปอัพประกาศ" class="px-2.5 py-1 bg-white/15 hover:bg-white/25 rounded-lg text-xs font-medium transition flex items-center gap-1">
                                <i class="fa-solid fa-expand"></i> ขยาย
                            </button>
                            <button type="button" id="editAnnouncementBtn" onclick="openEditAnnouncementModal()" class="hidden px-2.5 py-1 bg-accent-500 hover:bg-accent-600 text-white rounded-lg text-xs font-medium transition flex items-center gap-1 shadow-sm">
                                <i class="fa-solid fa-pen-to-square"></i> แก้ไขประกาศ
                            </button>
                        </div>
                    </div>

                    <div class="p-4">
                        <div id="announcementContent">
                            <div class="flex items-start justify-between gap-2 mb-2">
                                <h3 id="annTitleDisplay" class="font-heading font-bold text-slate-800 text-base">
                                    แนวทางการขอใช้รถยนต์ราชการ ประจำปีงบประมาณ 2570
                                </h3>
                                <span id="annStatusBadge" class="shrink-0 px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-100 text-emerald-700">
                                    เปิดแจ้งเตือนอัปเดต
                                </span>
                            </div>
                            <p id="annBodyDisplay" class="text-sm text-slate-600 whitespace-pre-line leading-relaxed mb-3">
                                กรุณายื่นใบขออนุญาตใช้รถยนต์ราชการล่วงหน้าอย่างน้อย 3 วันทำการ พร้อมแนบกำหนดการ/หนังสือเชิญประชุม เพื่อให้เจ้าหน้าที่จัดลำดับคิวรถและพนักงานขับรถได้อย่างเหมาะสม
                            </p>
                            <div id="annImageWrapper" class="hidden mb-3 bg-slate-100 rounded-xl border border-slate-200 p-2 flex justify-center">
                                <img id="annImageDisplay" src="" alt="เอกสารแนบประกาศ" class="max-h-64 w-auto object-contain rounded-lg cursor-pointer" onclick="openAnnouncementPopup()">
                            </div>
                            <div class="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-100">
                                <span id="annUpdatedBy">อัปเดตโดย: งานยานพาหนะ ศูนย์สุขภาพจิตที่ 8</span>
                                <span id="annUpdatedAt">-</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- ระบบแจ้งเตือนความเคลื่อนไหว: ใครทำอะไรบ้าง -->
                <div id="activityAuditCard" class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div class="px-4 py-3 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2">
                        <div>
                            <h2 class="font-heading font-bold text-slate-800 text-sm sm:text-base flex items-center gap-2">
                                <i class="fa-solid fa-clock-rotate-left text-moph-600"></i>
                                แจ้งเตือนใครทำอะไรบ้าง
                            </h2>
                            <p class="text-[11px] text-slate-500">ติดตามความเคลื่อนไหวล่าสุดแบบเรียลไทม์ เพื่อการตรวจสอบที่โปร่งใส</p>
                        </div>
                        <span id="activityAuditCountLabel" class="text-[11px] font-medium text-slate-500 tabular-nums shrink-0">0 รายการ</span>
                    </div>

                    <!-- Segmented Category Filter -->
                    <div class="px-3 py-2 border-b border-slate-100 bg-slate-50/40">
                        <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-lg overflow-x-auto">
                            <button type="button" id="actFilterBtn_all" onclick="setActivityFeedFilter('all')"
                                class="px-2.5 py-1 rounded-md text-[11px] font-heading font-semibold bg-white text-moph-700 shadow-xs whitespace-nowrap shrink-0 transition">
                                ทั้งหมด
                            </button>
                            <button type="button" id="actFilterBtn_booking" onclick="setActivityFeedFilter('booking')"
                                class="px-2.5 py-1 rounded-md text-[11px] font-heading font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 transition">
                                คำขอใช้รถ
                            </button>
                            <button type="button" id="actFilterBtn_approval" onclick="setActivityFeedFilter('approval')"
                                class="px-2.5 py-1 rounded-md text-[11px] font-heading font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 transition">
                                จัดรถ/อนุมัติ
                            </button>
                            <button type="button" id="actFilterBtn_driver" onclick="setActivityFeedFilter('driver')"
                                class="px-2.5 py-1 rounded-md text-[11px] font-heading font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 transition">
                                ขับรถ/ไมล์
                            </button>
                            <button type="button" id="actFilterBtn_system" onclick="setActivityFeedFilter('system')"
                                class="px-2.5 py-1 rounded-md text-[11px] font-heading font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 transition">
                                ประกาศ/ตั้งค่า
                            </button>
                        </div>
                    </div>

                    <div id="activityAuditList" class="divide-y divide-slate-100 max-h-[430px] overflow-y-auto text-xs">
                        <div class="p-6 text-center text-slate-400">ยังไม่มีบันทึกความเคลื่อนไหวในระบบ</div>
                    </div>
                </div>
            </div>
        </section>

        <!-- ROOM 2: คำนวณน้ำมัน, ที่พัก, แผนที่ & ขอใช้รถ + ตารางจัดลำดับคิว (ให้คำนวณน้ำมันขึ้นก่อน) -->
        <section id="roomBooking" class="hidden space-y-5">
            <!-- ส่วนที่ 1 (ขึ้นก่อน): ราคาน้ำมัน ปตท. + คำนวณค่าน้ำมัน + ที่พัก + Google Maps -->
            <div id="fuelPlannerSection" class="flex flex-col xl:flex-row gap-4 items-start no-print">
                <!-- FAR-LEFT SIDEBAR: PTT LIVE FUEL PRICES -->
                <aside class="w-full xl:w-[260px] shrink-0 xl:sticky xl:top-28">
                    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div class="bg-gradient-to-br from-[#0066B3] to-[#004A87] px-3.5 py-3 text-white">
                            <div class="flex items-center justify-between gap-2">
                                <div class="flex items-center gap-2 min-w-0">
                                    <span class="w-7 h-7 rounded-lg bg-white text-[#0066B3] font-heading font-extrabold text-xs flex items-center justify-center shadow-xs shrink-0">
                                        PTT
                                    </span>
                                    <div class="min-w-0">
                                        <h2 class="font-heading font-bold text-xs sm:text-sm leading-tight truncate">ราคาน้ำมันวันนี้ ปตท.</h2>
                                        <p id="pttUpdatedLabel" class="text-[10px] text-sky-100 truncate">กำลังอัปเดตล่าสุด...</p>
                                    </div>
                                </div>
                                <button type="button" onclick="fetchPttFuelPricesFromServer(true)" id="pttRefreshBtn" title="อัปเดตราคาน้ำมัน ปตท. ล่าสุด"
                                    class="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition shrink-0">
                                    <i class="fa-solid fa-rotate text-xs"></i>
                                </button>
                            </div>
                        </div>

                        <div class="p-2.5 space-y-2">
                            <div class="text-[11px] text-slate-500 bg-sky-50 border border-sky-100 rounded-xl px-2.5 py-1.5 leading-snug">
                                <i class="fa-solid fa-hand-pointer text-[#0066B3] mr-1"></i>
                                กดที่ชนิดน้ำมันเพื่อนำราคาไปใช้คำนวณทันที
                            </div>
                            <div id="pttFuelPricesList" class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-1 gap-1.5">
                                <div class="col-span-full py-4 text-center text-xs text-slate-400">
                                    <i class="fa-solid fa-spinner fa-spin mr-1"></i> กำลังดึงราคาน้ำมัน ปตท. วันนี้...
                                </div>
                            </div>
                            <div class="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 px-1">
                                <span>แหล่งข้อมูล: ปตท.</span>
                                <a href="https://gasprice.kapook.com/#brand-ptt" target="_blank" rel="noopener noreferrer" class="text-[#0066B3] hover:underline font-medium">
                                    kapook.com <i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i>
                                </a>
                            </div>
                        </div>
                    </div>
                </aside>

                <!-- FUEL CALCULATOR & HOTELS + MAPS SPLIT -->
                <div class="flex-1 w-full grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <!-- ระบบคำนวณค่าน้ำมันไปราชการ -->
                    <div id="fuelCalculatorCard" class="lg:col-span-6 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div class="bg-gradient-to-r from-accent-600 to-accent-500 px-4 py-3 flex items-center justify-between text-white">
                            <div class="flex items-center gap-2">
                                <i class="fa-solid fa-gas-pump"></i>
                                <h2 class="font-heading font-semibold text-sm sm:text-base">คำนวณค่าน้ำมันไปราชการ</h2>
                            </div>
                            <span class="text-xs bg-white/20 px-2.5 py-0.5 rounded-full font-medium">
                                จุดเริ่มต้น: ศูนย์สุขภาพจิตที่ 8 อุดรธานี
                            </span>
                        </div>

                        <div class="p-4 space-y-4">
                            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                <div class="sm:col-span-8">
                                    <label class="block text-xs font-semibold text-slate-600 mb-1">ประเภทรถ / อัตราสิ้นเปลือง</label>
                                    <select id="fuelVehicleSelect" onchange="handleFuelVehicleChange()" class="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs sm:text-sm bg-white focus:ring-2 focus:ring-accent-500 focus:border-accent-500 outline-none">
                                        <option value="van" data-rate="9.0" data-tank="70">รถตู้ 1 นง 8148 (9.0 กม./ลิตร)</option>
                                        <option value="pickup" data-rate="11.0" data-tank="80">รถกระบะ 4กษ 7359 (11.0 กม./ลิตร)</option>
                                        <option value="custom" data-rate="10.0" data-tank="70">กำหนดอัตราสิ้นเปลืองเอง</option>
                                    </select>
                                </div>
                                <div class="sm:col-span-4">
                                    <label class="block text-xs font-semibold text-slate-600 mb-1">สิ้นเปลือง (กม./ล.)</label>
                                    <input type="number" id="fuelRateInput" value="9.0" step="0.1" min="1" oninput="calculateFuel()"
                                        class="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs sm:text-sm bg-slate-50 focus:bg-white focus:ring-2 focus:ring-accent-500 outline-none font-semibold text-slate-800">
                                </div>
                            </div>

                            <!-- น้ำมันคงเหลือในถัง (%) -->
                            <div class="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-2">
                                <div class="flex items-center justify-between gap-2">
                                    <label class="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                                        <i class="fa-solid fa-gas-pump text-accent-600"></i> น้ำมันคงเหลือในถังรถ (%)
                                    </label>
                                    <span id="fuelTankRemainingLabel" class="text-[11px] font-semibold text-moph-700 tabular-nums">
                                        คงเหลือ 0% (0.0 ลิตร)
                                    </span>
                                </div>
                                <div class="grid grid-cols-5 gap-1.5">
                                    <button type="button" id="tankPctBtn_0" onclick="setFuelTankPercent(0)"
                                        class="py-1.5 rounded-lg text-xs font-heading font-bold bg-accent-600 text-white shadow-xs transition">0%</button>
                                    <button type="button" id="tankPctBtn_25" onclick="setFuelTankPercent(25)"
                                        class="py-1.5 rounded-lg text-xs font-heading font-bold bg-white border border-slate-200 text-slate-700 hover:bg-orange-50 transition">25%</button>
                                    <button type="button" id="tankPctBtn_50" onclick="setFuelTankPercent(50)"
                                        class="py-1.5 rounded-lg text-xs font-heading font-bold bg-white border border-slate-200 text-slate-700 hover:bg-orange-50 transition">50%</button>
                                    <button type="button" id="tankPctBtn_75" onclick="setFuelTankPercent(75)"
                                        class="py-1.5 rounded-lg text-xs font-heading font-bold bg-white border border-slate-200 text-slate-700 hover:bg-orange-50 transition">75%</button>
                                    <button type="button" id="tankPctBtn_100" onclick="setFuelTankPercent(100)"
                                        class="py-1.5 rounded-lg text-xs font-heading font-bold bg-white border border-slate-200 text-slate-700 hover:bg-orange-50 transition">100%</button>
                                </div>
                            </div>

                            <div>
                                <div class="flex items-center justify-between mb-1.5">
                                    <label class="text-xs font-semibold text-slate-600">รูปแบบการเดินทาง &amp; จุดหมายปลายทาง</label>
                                    <div class="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                                        <button type="button" id="btnSingleDest" onclick="setTripMode('single')" class="px-2.5 py-1 text-xs font-semibold rounded-md bg-white text-accent-600 shadow-sm transition">
                                            สถานที่เดียว
                                        </button>
                                        <button type="button" id="btnMultiDest" onclick="setTripMode('multi')" class="px-2.5 py-1 text-xs font-semibold rounded-md text-slate-600 hover:text-slate-900 transition">
                                            หลายสถานที่ (+จุดแวะ)
                                        </button>
                                    </div>
                                </div>

                                <div id="destinationsContainer" class="space-y-2.5"></div>

                                <button type="button" id="addDestinationBtn" onclick="addDestinationRow()" class="hidden mt-2 w-full py-2 border-2 border-dashed border-accent-300 hover:border-accent-500 text-accent-600 hover:bg-accent-50 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5">
                                    <i class="fa-solid fa-plus-circle"></i> เพิ่มจุดหมาย / จุดแวะถัดไป
                                </button>
                            </div>

                            <div class="grid grid-cols-3 gap-2.5 pt-1">
                                <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex flex-col justify-between">
                                    <label class="text-[11px] font-semibold text-slate-600">รูปแบบเส้นทาง</label>
                                    <label class="inline-flex items-center gap-1.5 mt-1 cursor-pointer">
                                        <input type="checkbox" id="isRoundTrip" checked onchange="calculateFuel()" class="w-4 h-4 rounded text-accent-600 focus:ring-accent-500">
                                        <span class="text-xs font-bold text-slate-800">ไป-กลับ (x2)</span>
                                    </label>
                                </div>
                                <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                                    <label for="bufferPercentInput" class="block text-[11px] font-semibold text-slate-600">เผื่อวิ่งพื้นที่ (%)</label>
                                    <input type="number" id="bufferPercentInput" value="10" min="0" max="100" oninput="calculateFuel()"
                                        class="w-full mt-1 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none focus:border-accent-500">
                                </div>
                                <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                                    <label for="fuelPriceInput" class="block text-[11px] font-semibold text-slate-600">ราคาน้ำมัน (บ./ล.)</label>
                                    <input type="number" id="fuelPriceInput" value="38.64" step="0.01" min="1" oninput="handleManualFuelPriceInput()"
                                        class="w-full mt-1 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none focus:border-accent-500">
                                </div>
                            </div>

                            <div class="bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-200 rounded-2xl p-3.5">
                                <div class="grid grid-cols-3 gap-2 text-center divide-x divide-orange-200/80">
                                    <div>
                                        <div class="text-[11px] text-slate-500 font-medium">ระยะทางรวมสุทธิ</div>
                                        <div class="text-base sm:text-lg font-heading font-bold text-slate-800 mt-0.5 tabular-nums">
                                            <span id="calcTotalKm">0</span> <span class="text-xs font-normal">กม.</span>
                                        </div>
                                    </div>
                                    <div>
                                        <div id="calcLitersTitle" class="text-[11px] text-slate-500 font-medium">น้ำมันต้องเติมสุทธิ</div>
                                        <div class="text-base sm:text-lg font-heading font-bold text-moph-700 mt-0.5 tabular-nums">
                                            <span id="calcTotalLiters">0.0</span> <span class="text-xs font-normal">ลิตร</span>
                                        </div>
                                    </div>
                                    <div>
                                        <div id="calcCostTitle" class="text-[11px] text-slate-500 font-medium">งบค่าน้ำมันสุทธิ</div>
                                        <div class="text-base sm:text-lg font-heading font-bold text-accent-600 mt-0.5 tabular-nums">
                                            <span id="calcTotalCost">0</span> <span class="text-xs font-normal">บาท</span>
                                        </div>
                                    </div>
                                </div>
                                <div id="calcFuelBreakdownNote" class="hidden mt-2 text-[11px] text-slate-600 bg-white/80 border border-orange-200/70 rounded-xl px-2.5 py-1.5 text-center"></div>

                                <div class="mt-3 pt-3 border-t border-orange-200/70 flex flex-wrap gap-2">
                                    <a id="googleMapsRouteLink" href="https://www.google.com/maps/dir/ศูนย์สุขภาพจิตที่+8+อุดรธานี/" target="_blank" rel="noopener noreferrer"
                                        class="flex-1 py-2 px-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm">
                                        <i class="fa-solid fa-map-location-dot text-blue-600"></i> ดูเส้นทาง Google Maps
                                    </a>
                                    <button type="button" onclick="transferFuelToBookingForm()"
                                        class="flex-1 py-2 px-3 bg-moph-600 hover:bg-moph-700 text-white rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm">
                                        <i class="fa-solid fa-share-from-square"></i> ส่งเข้าฟอร์มจองคิวรถ
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- ค้นหาที่พัก + Google Maps -->
                    <div class="lg:col-span-6 space-y-4">
                        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                            <div class="bg-gradient-to-r from-moph-600 to-emerald-600 px-4 py-3 flex items-center justify-between text-white">
                                <div class="flex items-center gap-2">
                                    <i class="fa-solid fa-hotel"></i>
                                    <h2 class="font-heading font-semibold text-sm sm:text-base">ค้นหาที่พักทุกประเภทใกล้โรงพยาบาลประจำจังหวัด</h2>
                                </div>
                                <span id="hotelTotalBadge" class="text-xs bg-white/20 px-2.5 py-0.5 rounded-full font-medium tabular-nums">พบ 0 แห่ง</span>
                            </div>

                            <div class="p-4 space-y-3">
                                <div class="flex gap-2">
                                    <div class="flex-1">
                                        <label for="provinceSelect" class="sr-only">เลือกจังหวัด</label>
                                        <select id="provinceSelect" onchange="searchHotelsByProvince()" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-moph-500 focus:border-moph-500 outline-none"></select>
                                    </div>
                                    <button type="button" onclick="searchHotelsByProvince(true)" class="px-3.5 py-2 bg-moph-600 hover:bg-moph-700 text-white rounded-xl text-sm font-medium transition flex items-center gap-1.5 shrink-0 shadow-sm">
                                        <i class="fa-solid fa-magnifying-glass"></i> ค้นหา
                                    </button>
                                </div>

                                <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                                    <div class="sm:col-span-5">
                                        <select id="hotelTypeFilter" onchange="renderFilteredHotels()" class="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs bg-slate-50 focus:bg-white focus:ring-2 focus:ring-moph-500 outline-none font-medium text-slate-700">
                                            <option value="all">ทุกประเภทที่พัก (โรงแรม/รีสอร์ท/อพาร์ตเมนต์)</option>
                                            <option value="hotel">โรงแรม (Hotel)</option>
                                            <option value="resort">รีสอร์ท (Resort)</option>
                                            <option value="apartment">อพาร์ตเมนต์ / เซอร์วิสอพาร์ตเมนต์</option>
                                            <option value="guesthouse">เกสต์เฮาส์ / โฮสเทล / แมนชั่น</option>
                                        </select>
                                    </div>
                                    <div class="sm:col-span-7 relative">
                                        <i class="fa-solid fa-filter text-slate-400 text-[11px] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
                                        <input type="text" id="hotelKeywordInput" oninput="renderFilteredHotels()" placeholder="พิมพ์ชื่อที่พักเพื่อกรองรายการ..."
                                            class="w-full rounded-xl border border-slate-300 pl-8 pr-3 py-1.5 text-xs bg-slate-50 focus:bg-white focus:ring-2 focus:ring-moph-500 outline-none">
                                    </div>
                                </div>

                                <div id="hospitalInfoBox" class="bg-moph-50/70 border border-moph-200 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
                                    <div>
                                        <div class="text-moph-800 font-semibold flex items-center gap-1.5">
                                            <i class="fa-solid fa-hospital text-moph-600"></i>
                                            <span id="refHospitalName">โรงพยาบาลอุดรธานี</span>
                                        </div>
                                        <div id="refHospitalCoords" class="text-slate-500 text-[11px] mt-0.5 tabular-nums">พิกัดอ้างอิง: 17.4156, 102.7872 • รัศมีค้นหา 10 กม.</div>
                                    </div>
                                    <a id="refHospitalMapLink" href="#" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1.5 bg-white hover:bg-moph-100 text-moph-700 border border-moph-200 rounded-lg font-medium shrink-0 transition">
                                        แผนที่ รพ. <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
                                    </a>
                                </div>

                                <div id="hotelResultsContainer" class="space-y-2 max-h-80 overflow-y-auto pr-1"></div>
                            </div>
                        </div>

                        <!-- Google Maps ค้นหาเส้นทางและดึงระยะทางไปราชการ -->
                        <div id="googleMapsPanelMount" class="w-full"></div>
                    </div>
                </div>
            </div>

            <!-- ส่วนที่ 2: ฟอร์มจองคิวขอใช้รถไปราชการ -->
            <div id="bookingFormCard" class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden no-print">
                <div class="bg-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-white">
                    <div class="flex items-center gap-2">
                        <i class="fa-solid fa-calendar-plus text-moph-400"></i>
                        <h3 id="bookingFormTitle" class="font-heading font-semibold text-sm sm:text-base">
                            บันทึกขอใช้รถยนต์ราชการ / จัดลำดับคิวงาน (เชื่อมโยงใบขอรถ แบบ 3)
                        </h3>
                    </div>
                    <div class="flex items-center gap-2">
                        <button type="button" id="manageStaffDirectoryHeaderBtn" onclick="openStaffDirectoryModal()" class="px-2.5 py-1 bg-white/15 hover:bg-white/25 rounded-lg text-xs font-medium transition flex items-center gap-1">
                            <i class="fa-solid fa-users-gear text-amber-300"></i> จัดการรายชื่อบุคลากร
                        </button>
                        <button type="button" id="cancelEditBtn" onclick="resetBookingForm()" class="hidden px-2.5 py-1 bg-rose-500 hover:bg-rose-600 rounded-lg text-xs font-medium transition">
                            ยกเลิกการแก้ไข
                        </button>
                    </div>
                </div>

                <form id="bookingForm" onsubmit="handleBookingSubmit(event)" class="p-4 space-y-3.5">
                    <input type="hidden" id="editBookingId" value="">

                    <div id="bookingLoginRequiredBanner" class="bg-amber-50 border border-amber-300 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center gap-2.5 text-xs sm:text-sm text-amber-900">
                            <div class="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                                <i class="fa-solid fa-user-lock"></i>
                            </div>
                            <div>
                                <div class="font-heading font-bold">กรุณาเข้าสู่ระบบก่อนกดขอใช้รถยนต์ราชการ</div>
                                <div class="text-xs text-amber-800">เพื่อระบุตัวตนผู้ขอใช้รถและตรวจสอบสิทธิ์การแก้ไข/ลบรายการตามระเบียบ</div>
                            </div>
                        </div>
                        <button type="button" onclick="openLoginModal()" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-heading font-semibold shadow-sm transition flex items-center gap-1.5">
                            <i class="fa-solid fa-right-to-bracket"></i> เข้าสู่ระบบทันที
                        </button>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-semibold text-slate-700 mb-1">
                                1. ข้าพเจ้า (ผู้ขอใช้รถ) <span class="text-rose-500">*</span>
                                <span id="requesterLockHint" class="hidden text-[10px] text-moph-700 font-normal">(ล็อคตามชื่อผู้เข้าสู่ระบบ)</span>
                            </label>
                            <select id="reqStaffSelect" onchange="handleRequesterSelectChange()" required
                                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-moph-500 outline-none"></select>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-slate-700 mb-1">
                                ตำแหน่งผู้ขอใช้รถ <span class="text-[11px] font-normal text-moph-700">(ล็อคตามฐานข้อมูล)</span>
                            </label>
                            <input type="text" id="reqPositionInput" readonly
                                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-slate-100 text-slate-600 cursor-not-allowed outline-none font-medium">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div class="sm:col-span-5">
                            <label class="block text-xs font-semibold text-slate-700 mb-1">
                                2. ขออนุญาตใช้รถราชการไปที่ <span class="text-rose-500">*</span>
                            </label>
                            <input type="text" id="reqLocationInput" required placeholder="เช่น โรงเรียนเทศบาล 6 จังหวัดอุดรธานี"
                                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-moph-500 outline-none">
                        </div>
                        <div class="sm:col-span-5">
                            <label class="block text-xs font-semibold text-slate-700 mb-1">
                                3. เพื่อ (ภารกิจ / โครงการ) <span class="text-rose-500">*</span>
                            </label>
                            <input type="text" id="reqPurposeInput" required placeholder="เช่น ออกบูธจัดกิจกรรมวันเอดส์โลก"
                                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-moph-500 outline-none">
                        </div>
                        <div class="sm:col-span-2">
                            <label class="block text-xs font-semibold text-slate-700 mb-1">
                                ผู้โดยสาร (คน) <span class="text-rose-500">*</span>
                            </label>
                            <input type="number" id="reqPassengersInput" required min="1" max="50" value="1"
                                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-center focus:ring-2 focus:ring-moph-500 outline-none"
                                title="จำนวนผู้โดยสารไม่รวมพนักงานขับรถ">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div class="sm:col-span-3">
                            <label class="block text-xs font-semibold text-slate-700 mb-1">
                                4. ในวันที่ <span class="text-rose-500">*</span>
                            </label>
                            <input type="date" id="reqStartDateInput" required onchange="syncEndDateMin()"
                                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-moph-500 outline-none">
                        </div>
                        <div class="sm:col-span-2">
                            <label class="block text-xs font-semibold text-slate-700 mb-1">
                                เวลาออก (24 ชม.) <span class="text-rose-500">*</span>
                            </label>
                            <input type="hidden" id="reqStartTimeInput" value="08:30">
                            <div class="w-full rounded-xl border border-slate-300 px-1.5 py-2 text-sm bg-white flex items-center justify-center gap-0.5 focus-within:ring-2 focus-within:ring-moph-500">
                                <select id="reqStartTimeInputHour" onchange="sync24hTimeSelectToHidden('reqStartTimeInput', 'reqStartTimeInputHour', 'reqStartTimeInputMin', ':')"
                                    class="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer text-center" aria-label="ชั่วโมงออก">
                                    ${build24hHourOptions('08')}
                                </select>
                                <span class="font-bold text-slate-500">:</span>
                                <select id="reqStartTimeInputMin" onchange="sync24hTimeSelectToHidden('reqStartTimeInput', 'reqStartTimeInputHour', 'reqStartTimeInputMin', ':')"
                                    class="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer text-center" aria-label="นาทีออก">
                                    ${build24hMinuteOptions('30')}
                                </select>
                                <span class="text-xs text-slate-500 font-medium ml-0.5">น.</span>
                            </div>
                        </div>
                        <div class="sm:col-span-3">
                            <label class="block text-xs font-semibold text-slate-700 mb-1">
                                ถึงวันที่ <span class="text-rose-500">*</span>
                            </label>
                            <input type="date" id="reqEndDateInput" required
                                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-moph-500 outline-none">
                        </div>
                        <div class="sm:col-span-2">
                            <label class="block text-xs font-semibold text-slate-700 mb-1">
                                เวลากลับ (24 ชม.) <span class="text-rose-500">*</span>
                            </label>
                            <input type="hidden" id="reqEndTimeInput" value="16:30">
                            <div class="w-full rounded-xl border border-slate-300 px-1.5 py-2 text-sm bg-white flex items-center justify-center gap-0.5 focus-within:ring-2 focus-within:ring-moph-500">
                                <select id="reqEndTimeInputHour" onchange="sync24hTimeSelectToHidden('reqEndTimeInput', 'reqEndTimeInputHour', 'reqEndTimeInputMin', ':')"
                                    class="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer text-center" aria-label="ชั่วโมงกลับ">
                                    ${build24hHourOptions('16')}
                                </select>
                                <span class="font-bold text-slate-500">:</span>
                                <select id="reqEndTimeInputMin" onchange="sync24hTimeSelectToHidden('reqEndTimeInput', 'reqEndTimeInputHour', 'reqEndTimeInputMin', ':')"
                                    class="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer text-center" aria-label="นาทีกลับ">
                                    ${build24hMinuteOptions('30')}
                                </select>
                                <span class="text-xs text-slate-500 font-medium ml-0.5">น.</span>
                            </div>
                        </div>
                        <div class="sm:col-span-2">
                            <label class="block text-xs font-semibold text-slate-700 mb-1">
                                เบอร์โทรติดต่อ <span class="text-rose-500">*</span>
                            </label>
                            <input type="tel" id="reqPhoneInput" required placeholder="08x-xxxxxxx"
                                class="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm focus:ring-2 focus:ring-moph-500 outline-none">
                        </div>
                    </div>

                    <div id="reqFleetDispatchRow" class="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1 border-t border-slate-100 items-end">
                        <div id="reqVehicleFieldWrap" class="sm:col-span-4">
                            <label class="block text-xs font-semibold text-slate-700 mb-1">
                                รถยนต์ราชการ <span class="text-rose-500">*</span>
                                <span id="vehicleLockHint" class="hidden text-[10px] text-amber-600 font-normal">(เฉพาะเจ้าหน้าที่รถ/แอดมิน)</span>
                            </label>
                            <select id="reqVehicleInput" required class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-moph-500 outline-none">
                                <option value="รถตู้ 1 นง 8148 กรุงเทพมหานคร">รถตู้ 1 นง 8148 กรุงเทพมหานคร</option>
                                <option value="รถกระบะ 4กษ 7359 กรุงเทพมหานคร">รถกระบะ 4กษ 7359 กรุงเทพมหานคร</option>
                            </select>
                        </div>
                        <div id="reqDriverFieldWrap" class="sm:col-span-5">
                            <div class="flex items-center justify-between mb-1">
                                <label class="block text-xs font-semibold text-slate-700">
                                    พนักงานขับรถ <span class="text-rose-500">*</span>
                                    <span id="driverLockHint" class="hidden text-[10px] text-amber-600 font-normal">(เฉพาะเจ้าหน้าที่รถ/แอดมิน)</span>
                                </label>
                                <button type="button" id="btnRandomDriverForm" onclick="assignBalancedRandomDriverToForm()" title="สุ่มชื่อคนขับโดยเฉลี่ยรอบขับให้เท่าๆ กัน (ยกเว้น นายปฏิพัทธ์ สอนสุภาพ)"
                                    class="px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-semibold transition flex items-center gap-1">
                                    <i class="fa-solid fa-shuffle"></i> สุ่มคนขับ (เฉลี่ยรอบ)
                                </button>
                            </div>
                            <select id="reqDriverInput" required class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-moph-500 outline-none">
                                <option value="นายธีราวัฒน์ อาสนะ">1. นายธีราวัฒน์ อาสนะ</option>
                                <option value="นายอัศวเทวินทร์ ไพบูลย์">2. นายอัศวเทวินทร์ ไพบูลย์</option>
                                <option value="นายปฏิพัทธ์ สอนสุภาพ">3. นายปฏิพัทธ์ สอนสุภาพ</option>
                            </select>
                        </div>
                        <div id="reqStatusFieldWrap" class="sm:col-span-3">
                            <label class="block text-xs font-semibold text-slate-700 mb-1">
                                สถานะการอนุมัติ
                                <span id="approvalLockHint" class="hidden text-[10px] text-amber-600 font-normal">(เฉพาะผู้อนุญาต/แอดมิน)</span>
                            </label>
                            <select id="reqStatusInput" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-moph-500 outline-none font-semibold">
                                <option value="pending">รอจัดรถ</option>
                                <option value="pending_director">รอ ผอ. อนุมัติ</option>
                                <option value="approved">อนุมัติแล้ว</option>
                                <option value="completed">เสร็จสิ้นภารกิจ</option>
                                <option value="rejected">ไม่อนุมัติ</option>
                            </select>
                        </div>
                        <div id="reqRegularUserQueueNote" class="hidden sm:col-span-9">
                            <div class="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 flex items-center gap-2">
                                <i class="fa-solid fa-circle-info text-moph-600 shrink-0"></i>
                                <span>หัวหน้างานยานพาหนะจะเป็นผู้พิจารณามอบหมายรถยนต์ราชการและพนักงานขับรถให้หลังจากท่านยื่นคำขอค่ะ</span>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div class="sm:col-span-3">
                            <label class="block text-xs font-semibold text-slate-700 mb-1">ระยะทางรวม (กม.)</label>
                            <input type="number" id="reqDistanceInput" min="0" step="1" value="0"
                                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-moph-500 outline-none tabular-nums">
                        </div>
                        <div class="sm:col-span-3">
                            <label class="block text-xs font-semibold text-slate-700 mb-1">งบค่าน้ำมัน (บาท)</label>
                            <input type="number" id="reqFuelCostInput" min="0" step="1" value="0"
                                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-moph-500 outline-none tabular-nums">
                        </div>
                        <div class="sm:col-span-6">
                            <label class="block text-xs font-semibold text-slate-700 mb-1">ที่พักแนะนำ / โรงแรม</label>
                            <input type="text" id="reqHotelInput" placeholder="ระบุชื่อโรงแรมที่พัก (ถ้ามี)"
                                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-moph-500 outline-none">
                        </div>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <span class="text-xs text-slate-500">
                            <i class="fa-solid fa-shield-halved text-moph-600"></i> ระบบตรวจสอบคิวรถซ้ำและคนขับซ้ำอัตโนมัติ
                        </span>
                        <div class="flex items-center gap-2 ml-auto">
                            <button type="button" onclick="previewCurrentFormAsForm3()" class="px-3.5 py-2 rounded-xl border border-moph-300 bg-moph-50 hover:bg-moph-100 text-moph-800 text-xs sm:text-sm font-heading font-semibold transition flex items-center gap-1.5">
                                <i class="fa-solid fa-file-word"></i> พิมพ์ใบขอรถ (แบบ 3) จากฟอร์มนี้
                            </button>
                            <button type="submit" id="submitBookingBtn" class="px-5 py-2 rounded-xl bg-moph-600 hover:bg-moph-700 text-white text-xs sm:text-sm font-heading font-semibold shadow-sm transition flex items-center gap-1.5">
                                <i class="fa-solid fa-floppy-disk"></i> บันทึกคิวงานไปราชการ
                            </button>
                        </div>
                    </div>
                </form>
            </div>

            <!-- ตารางจัดลำดับคิวการจองรถยนต์ราชการ -->
            <div id="queueTableCard" class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div id="pendingApprovalBanner" class="hidden bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border-b border-amber-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 no-print">
                    <div class="flex items-center gap-2 text-xs sm:text-sm text-amber-900">
                        <span class="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 animate-pulse">
                            <i class="fa-solid fa-bell"></i>
                        </span>
                        <div>
                            <span class="font-heading font-bold">แจ้งเตือนถึงผู้มีสิทธิ์อนุญาต/สั่งใช้รถ:</span>
                            <span id="pendingApprovalBannerText">มีรายการขอใช้รถรออนุมัติและจัดรถ 1 รายการ</span>
                        </div>
                    </div>
                    <button type="button" onclick="openFirstPendingApproval()"
                        class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-heading font-semibold shadow-sm transition flex items-center gap-1.5">
                        <i class="fa-solid fa-stamp"></i> ตรวจสอบและกดอนุมัติ/จัดรถ
                    </button>
                </div>

                <div class="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
                    <div>
                        <h3 class="font-heading font-bold text-slate-800 text-sm sm:text-base flex items-center gap-2">
                            <i class="fa-solid fa-list-ol text-moph-600"></i>
                            ตารางจัดลำดับคิวการจองรถยนต์ราชการ (ขอก่อน–หลัง)
                        </h3>
                        <p id="tableFilterSubtitle" class="text-xs text-slate-500">แสดงรายการทั้งหมดในเดือนที่เลือก</p>
                    </div>
                    <div class="flex items-center gap-2 flex-wrap no-print">
                        <div class="flex items-center gap-1">
                            <button type="button" onclick="changeDashboardMonth(-1)" class="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 flex items-center justify-center text-slate-600 transition" title="เดือนก่อนหน้า">
                                <i class="fa-solid fa-chevron-left text-[11px]"></i>
                            </button>
                            <span id="queueMonthLabel" class="font-heading font-bold text-xs text-moph-800 bg-moph-50 border border-moph-200 px-2.5 py-1 rounded-lg min-w-[125px] text-center tabular-nums">
                                ธันวาคม พ.ศ. 2569
                            </span>
                            <button type="button" onclick="changeDashboardMonth(1)" class="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 flex items-center justify-center text-slate-600 transition" title="เดือนถัดไป">
                                <i class="fa-solid fa-chevron-right text-[11px]"></i>
                            </button>
                        </div>
                        <button type="button" id="queueOpenLogbookBtn" onclick="openVehicleLogbookModal('')" class="px-3 py-1.5 bg-accent-600 hover:bg-accent-700 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-sm">
                            <i class="fa-solid fa-gauge-high"></i> ลงเลขไมล์/เติมน้ำมัน &amp; ใบสรุป
                        </button>
                        <button type="button" id="queueOpenForm3Btn" onclick="openForm3Modal('')" class="px-3 py-1.5 bg-moph-600 hover:bg-moph-700 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-sm">
                            <i class="fa-solid fa-print"></i> สร้าง/พิมพ์ใบขอรถ (แบบ 3)
                        </button>
                        <button type="button" id="queueOpenForm4Btn" onclick="openForm4Modal('')" class="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-sm">
                            <i class="fa-solid fa-book-open"></i> บันทึกการใช้รถ (แบบ 4)
                        </button>
                        <button type="button" onclick="printDashboardTable()" class="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-sm">
                            <i class="fa-solid fa-table-list text-slate-600"></i> พิมพ์ตารางคิว
                        </button>
                    </div>
                </div>

                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                            <tr class="bg-slate-100/80 text-slate-600 font-heading text-xs border-b border-slate-200">
                                <th class="py-2.5 px-3 text-center w-12">คิว</th>
                                <th class="py-2.5 px-3">วัน-เวลาที่ยื่นจอง</th>
                                <th class="py-2.5 px-3">วันที่และเวลาเดินทาง</th>
                                <th class="py-2.5 px-3">สถานที่ / ภารกิจ / ผู้ขอใช้รถ</th>
                                <th class="py-2.5 px-3">รถยนต์ &amp; พนักงานขับรถ</th>
                                <th class="py-2.5 px-3 text-center">สถานะ</th>
                                <th class="py-2.5 px-3 text-center no-print">ใบขอรถ &amp; จัดการ</th>
                            </tr>
                        </thead>
                        <tbody id="bookingQueueTableBody" class="divide-y divide-slate-100"></tbody>
                    </table>
                </div>
            </div>
        </section>

        <!-- ROOM 3: สถิติการใช้รถ (เฉพาะ พนักงานขับรถ หลัก/สำรอง, หัวหน้างาน, Super Admin) -->
        <section id="roomStats" class="hidden space-y-5 no-print">
            <!-- 3.1 Month Filter Bar & KPI Cards -->
            <div id="monthlyStatsCard" class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div class="flex items-center gap-2">
                        <div class="w-8 h-8 rounded-lg bg-moph-100 text-moph-700 flex items-center justify-center">
                            <i class="fa-solid fa-chart-pie"></i>
                        </div>
                        <div>
                            <h2 class="font-heading font-bold text-slate-800 text-base">สรุปสถิติการใช้รถยนต์ราชการรายเดือน</h2>
                            <p class="text-xs text-slate-500">ข้อมูลอัปเดตอัตโนมัติตามเดือนที่เลือก</p>
                        </div>
                    </div>

                    <div class="flex items-center gap-2 no-print">
                        <button type="button" id="kpiAnnualSummaryBtn" onclick="openAnnualSummaryModal()" class="px-3 py-1.5 text-xs font-heading font-semibold bg-emerald-800 hover:bg-emerald-900 text-amber-200 rounded-xl shadow-xs transition flex items-center gap-1.5" title="เปิดรายงานสรุปปีงบประมาณ / แยกพิมพ์รายเดือนเสนอผู้อำนวยการ">
                            <i class="fa-solid fa-file-contract text-amber-300"></i> สรุปปีงบฯ / เสนอ ผอ.
                        </button>
                        <button type="button" onclick="changeDashboardMonth(-1)" class="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-600 transition" title="เดือนก่อนหน้า">
                            <i class="fa-solid fa-chevron-left text-xs"></i>
                        </button>
                        <span id="dashboardMonthLabel" class="font-heading font-bold text-sm text-moph-800 bg-moph-50 border border-moph-200 px-3.5 py-1.5 rounded-xl min-w-[155px] text-center tabular-nums">
                            ธันวาคม พ.ศ. 2569
                        </span>
                        <button type="button" onclick="changeDashboardMonth(1)" class="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-600 transition" title="เดือนถัดไป">
                            <i class="fa-solid fa-chevron-right text-xs"></i>
                        </button>
                        <button type="button" onclick="resetToCurrentMonth()" class="px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition">
                            เดือนนี้
                        </button>
                    </div>
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div class="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                        <div class="flex items-center justify-between text-slate-500 text-xs font-medium">
                            <span>งานไปราชการทั้งหมด</span>
                            <i class="fa-solid fa-route text-moph-600"></i>
                        </div>
                        <div class="mt-1.5 flex items-baseline gap-1">
                            <span id="kpiTotalTrips" class="text-2xl font-heading font-bold text-slate-800 tabular-nums">0</span>
                            <span class="text-xs text-slate-500">เที่ยว</span>
                        </div>
                    </div>

                    <div class="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                        <div class="flex items-center justify-between text-slate-500 text-xs font-medium">
                            <span>ระยะทางรวมในเดือน</span>
                            <i class="fa-solid fa-road text-blue-600"></i>
                        </div>
                        <div class="mt-1.5 flex items-baseline gap-1">
                            <span id="kpiTotalKm" class="text-2xl font-heading font-bold text-slate-800 tabular-nums">0</span>
                            <span class="text-xs text-slate-500">กม.</span>
                        </div>
                    </div>

                    <div class="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                        <div class="flex items-center justify-between text-slate-500 text-xs font-medium">
                            <span>งบค่าน้ำมันรวม</span>
                            <i class="fa-solid fa-coins text-accent-600"></i>
                        </div>
                        <div class="mt-1.5 flex items-baseline gap-1">
                            <span id="kpiTotalFuelCost" class="text-2xl font-heading font-bold text-accent-600 tabular-nums">0</span>
                            <span class="text-xs text-slate-500">บาท</span>
                        </div>
                    </div>

                    <div class="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                        <div class="flex items-center justify-between text-slate-500 text-xs font-medium">
                            <span>คิวรอดำเนินการ</span>
                            <i class="fa-solid fa-clock text-amber-500"></i>
                        </div>
                        <div class="mt-1.5 flex items-baseline gap-1">
                            <span id="kpiPendingTrips" class="text-2xl font-heading font-bold text-amber-600 tabular-nums">0</span>
                            <span class="text-xs text-slate-500">รายการ</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 3.2 สถิติรอบขับพนักงานขับรถ (3 นาย) & สถิติการใช้งานรถยนต์ราชการ (2 คัน) -->
            <div id="fleetDriverStatsRow" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                    <div class="flex items-center justify-between mb-3">
                        <h3 class="font-heading font-bold text-sm text-slate-800 flex items-center gap-2">
                            <i class="fa-solid fa-id-card text-moph-600"></i>
                            สถิติรอบขับพนักงานขับรถ (3 นาย)
                        </h3>
                        <span class="text-[11px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full flex items-center gap-1" title="ล็อกรายชื่อบุคลากรหลัก">
                            <i class="fa-solid fa-lock text-[10px]"></i> ข้อมูลหลัก
                        </span>
                    </div>
                    <div id="driverStatsList" class="space-y-2.5"></div>
                </div>

                <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                    <div class="flex items-center justify-between mb-3">
                        <h3 class="font-heading font-bold text-sm text-slate-800 flex items-center gap-2">
                            <i class="fa-solid fa-car-side text-accent-600"></i>
                            สถิติการใช้งานรถยนต์ราชการ (2 คัน)
                        </h3>
                        <span class="text-[11px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full flex items-center gap-1" title="ล็อกทะเบียนรถราชการหลัก">
                            <i class="fa-solid fa-lock text-[10px]"></i> ข้อมูลหลัก
                        </span>
                    </div>
                    <div id="vehicleStatsList" class="space-y-2.5"></div>
                </div>
            </div>
        </section>

    </main>

    <!-- Footer Credit -->
    <footer class="bg-white border-t border-slate-200 py-4 px-4 mt-8 text-center no-print">
        <p class="text-xs sm:text-sm font-heading font-medium text-slate-600">
            ออกแบบและพัฒนาโดย <span class="text-moph-700 font-bold">นายอัศวเทวินทร์ ไพบูลย์</span> • งานยานพาหนะ ศูนย์สุขภาพจิตที่ 8 อุดรธานี
        </p>
    </footer>

    <!-- Toast Notification Container -->
    <div id="toastContainer" class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none no-print"></div>
`;
