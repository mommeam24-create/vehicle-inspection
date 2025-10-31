// ข้อมูลตัวอย่าง
let customers = [
    {
        id: 1,
        name: 'สาย สายสายแรก',
        phone: '0859355522',
        brand: 'TOYOTA',
        model: 'COROLLA',
        province: 'กรุงเทพมหานคร',
        createdAt: '2024-10-01'
    },
    {
        id: 2,
        name: 'สมชาย ใจดี',
        phone: '0891234567',
        brand: 'HONDA',
        model: 'CIVIC',
        province: 'สมุทรปราการ',
        createdAt: '2024-10-05'
    },
    {
        id: 3,
        name: 'วรรณา กล้าหาญ',
        phone: '0829876543',
        brand: 'ISUZU',
        model: 'D-MAX',
        province: 'นนทบุรี',
        createdAt: '2024-10-10'
    }
];

let inspections = [
    {
        id: 1,
        date: '27/10/2024',
        customerId: 1,
        type: 'ตรวจทั่วไป',
        result: 'conditional',
        notes: 'ต้องเปลี่ยนยางภายใน 1 เดือน, เบรคต้องปรับปรุง',
        inspector: 'กองตรวจสภาพรถ'
    },
    {
        id: 2,
        date: '25/10/2024',
        customerId: 2,
        type: 'ต่ออายุทะเบียน',
        result: 'passed',
        notes: 'สภาพรถดีทุกประการ',
        inspector: 'กองตรวจสภาพรถ'
    },
    {
        id: 3,
        date: '24/10/2024',
        customerId: 3,
        type: 'ตรวจซ้ำ',
        result: 'failed',
        notes: 'ระบบเบรคมีปัญหา, ไฟหน้าขาด',
        inspector: 'กองตรวจสภาพรถ'
    },
    {
        id: 4,
        date: '23/10/2024',
        customerId: 1,
        type: 'ตรวจประจำปี',
        result: 'passed',
        notes: 'ผ่านการตรวจตามมาตรฐาน',
        inspector: 'กองตรวจสภาพรถ'
    }
];

// ตัวแปร global สำหรับ charts
let monthlyChart, resultsChart;

// เริ่มต้นระบบ
document.addEventListener('DOMContentLoaded', function() {
    initDashboard();
    setupRealTimeUpdates();
    showWelcomeTips();
});

function initDashboard() {
    updateKPICards();
    loadInspectionsTable();
    initializeCharts();
    populateCarSelect();
    loadHelpContent();
    loadTipsContent();
}

function updateKPICards() {
    // คำนวณลูกค้าใหม่เดือนนี้
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const newCustomersThisMonth = customers.filter(customer => {
        const customerDate = new Date(customer.createdAt);
        return customerDate.getMonth() === currentMonth && customerDate.getFullYear() === currentYear;
    }).length;

    // คำนวณการตรวจซ้ำเดือนนี้
    const repeatInspections = inspections.filter(inspection => {
        const inspectionDate = new Date(inspection.date.split('/').reverse().join('-'));
        return inspectionDate.getMonth() === currentMonth && 
               inspectionDate.getFullYear() === currentYear &&
               inspection.type.includes('ซ้ำ');
    }).length;

    // คำนวณรถรอตรวจ (รถที่ตรวจไม่ผ่านและยังไม่ได้ตรวจซ้ำ)
    const pendingInspections = inspections.filter(inspection => {
        return inspection.result === 'failed' && 
               !inspections.some(i => i.customerId === inspection.customerId && 
                               new Date(i.date) > new Date(inspection.date));
    }).length;

    document.getElementById('totalCustomers').textContent = customers.length.toLocaleString();
    document.getElementById('newCustomers').textContent = newCustomersThisMonth;
    document.getElementById('repeatCustomers').textContent = repeatInspections;
    document.getElementById('pendingInspections').textContent = pendingInspections;
}

function loadInspectionsTable() {
    const tbody = document.getElementById('inspectionTableBody');
    tbody.innerHTML = '';

    // เรียงลำดับตามวันที่ล่าสุด
    const sortedInspections = [...inspections].sort((a, b) => {
        return new Date(b.date.split('/').reverse().join('-')) - new Date(a.date.split('/').reverse().join('-'));
    });

    // แสดงเฉพาะ 5 รายการล่าสุด
    const recentInspections = sortedInspections.slice(0, 5);

    if (recentInspections.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    <i class="fas fa-inbox fa-2x mb-3 d-block"></i>
                    ยังไม่มีข้อมูลการตรวจ
                </td>
            </tr>
        `;
        return;
    }

    recentInspections.forEach(inspection => {
        const customer = customers.find(c => c.id === inspection.customerId);
        if (customer) {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${inspection.date}</td>
                <td>${customer.brand} ${customer.model}</td>
                <td>${customer.name}</td>
                <td><span class="status-${inspection.result}">${getStatusText(inspection.result)}</span></td>
                <td><span class="inspection-type-badge type-${inspection.type.replace(/\s+/g, '-')}">${inspection.type}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="showInspectionHistory(${inspection.customerId})">
                        <i class="fas fa-chart-bar me-1"></i> ดูประวัติ
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        }
    });
}

function initializeCharts() {
    // กราฟปริมาณการตรวจรายเดือน
    const monthlyCtx = document.getElementById('monthlyChart').getContext('2d');
    monthlyChart = new Chart(monthlyCtx, {
        type: 'bar',
        data: {
            labels: ['ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.'],
            datasets: [{
                label: 'จำนวนรถ (คัน)',
                data: [35, 42, 47, 28],
                backgroundColor: 'rgba(52, 152, 219, 0.7)',
                borderColor: 'rgba(52, 152, 219, 1)',
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `จำนวนการตรวจ: ${context.raw} คัน`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 10
                    }
                }
            }
        }
    });

    // กราฟสัดส่วนผลการตรวจ
    const resultsCtx = document.getElementById('resultsChart').getContext('2d');
    updateResultsChart();
}

function updateResultsChart() {
    // คำนวณสัดส่วนจากข้อมูลจริง
    const passedCount = inspections.filter(i => i.result === 'passed').length;
    const conditionalCount = inspections.filter(i => i.result === 'conditional').length;
    const failedCount = inspections.filter(i => i.result === 'failed').length;
    const total = inspections.length;
    
    const passedPercent = total > 0 ? Math.round((passedCount / total) * 100) : 0;
    const conditionalPercent = total > 0 ? Math.round((conditionalCount / total) * 100) : 0;
    const failedPercent = total > 0 ? Math.round((failedCount / total) * 100) : 0;

    if (resultsChart) {
        resultsChart.destroy();
    }

    const resultsCtx = document.getElementById('resultsChart').getContext('2d');
    resultsChart = new Chart(resultsCtx, {
        type: 'doughnut',
        data: {
            labels: ['ผ่าน', 'ผ่าน (มีเงื่อนไข)', 'ไม่ผ่าน'],
            datasets: [{
                data: [passedPercent, conditionalPercent, failedPercent],
                backgroundColor: [
                    'rgba(39, 174, 96, 0.8)',
                    'rgba(243, 156, 18, 0.8)',
                    'rgba(231, 76, 60, 0.8)'
                ],
                borderColor: [
                    'rgba(39, 174, 96, 1)',
                    'rgba(243, 156, 18, 1)',
                    'rgba(231, 76, 60, 1)'
                ],
                borderWidth: 2,
                hoverOffset: 15
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.label}: ${context.raw}%`;
                        }
                    }
                }
            }
        }
    });
}

function populateCarSelect() {
    const select = document.getElementById('carSelect');
    select.innerHTML = '<option value="">เลือกรถ...</option>';
    
    customers.forEach(customer => {
        const option = document.createElement('option');
        option.value = customer.id;
        option.textContent = `${customer.brand} ${customer.model} - ${customer.name}`;
        select.appendChild(option);
    });
}

// ฟังก์ชันแสดงฟอร์ม
function showAddCustomerForm() {
    const modal = new bootstrap.Modal(document.getElementById('customerModal'));
    document.getElementById('customerForm').reset();
    modal.show();
}

function showNewInspectionForm() {
    const modal = new bootstrap.Modal(document.getElementById('inspectionModal'));
    document.getElementById('inspectionForm').reset();
    populateCarSelect();
    modal.show();
}

function showInspectionHistory(customerId) {
    const customer = customers.find(c => c.id === customerId);
    const customerInspections = inspections.filter(i => i.customerId === customerId)
        .sort((a, b) => new Date(b.date.split('/').reverse().join('-')) - new Date(a.date.split('/').reverse().join('-')));
    
    if (customer) {
        document.getElementById('historyModalTitle').textContent = 
            `ประวัติการตรวจ - ${customer.brand} ${customer.model}`;
        
        let historyHTML = `
            <div class="customer-info mb-4 p-3 bg-light rounded">
                <h6>ข้อมูลลูกค้า</h6>
                <p><strong>เจ้าของ:</strong> ${customer.name}</p>
                <p><strong>โทร:</strong> ${customer.phone}</p>
                <p><strong>จังหวัด:</strong> ${customer.province}</p>
                <p><strong>รถ:</strong> ${customer.brand} ${customer.model}</p>
            </div>
            
            <div class="history-list">
                <h6>ประวัติการตรวจ (${customerInspections.length} ครั้ง)</h6>
                <div class="list-group">
        `;
        
        customerInspections.forEach(inspection => {
            historyHTML += `
                <div class="list-group-item">
                    <div class="d-flex justify-content-between align-items-start">
                        <div>
                            <strong>${inspection.date}</strong>
                            <div class="mt-1">
                                <span class="inspection-type-badge type-${inspection.type.replace(/\s+/g, '-')}">${inspection.type}</span>
                                <span class="badge ${getStatusBadgeClass(inspection.result)} ms-1">
                                    ${getStatusText(inspection.result)}
                                </span>
                            </div>
                            <div class="mt-2">
                                <small class="text-muted"><strong>ผู้ตรวจ:</strong> ${inspection.inspector}</small><br>
                                <small class="text-muted"><strong>รายละเอียด:</strong> ${inspection.notes}</small>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
        
        historyHTML += `
                </div>
            </div>
        `;
        
        document.getElementById('historyModalBody').innerHTML = historyHTML;
        
        const modal = new bootstrap.Modal(document.getElementById('historyModal'));
        modal.show();
    }
}

// ฟังก์ชันบันทึกข้อมูล
function saveCustomer() {
    const name = document.getElementById('customerName').value.trim();
    const phone = document.getElementById('customerPhone').value.trim();
    const brand = document.getElementById('carBrand').value.trim();
    const model = document.getElementById('carModel').value.trim();
    const province = document.getElementById('customerProvince').value.trim();

    if (!name || !phone || !brand || !model || !province) {
        showNotification('กรุณากรอกข้อมูลให้ครบถ้วน', 'danger');
        return;
    }

    // ตรวจสอบเบอร์โทรศัพท์
    if (!/^[0-9]{10}$/.test(phone)) {
        showNotification('กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (10 หลัก)', 'danger');
        return;
    }

    const newCustomer = {
        id: customers.length > 0 ? Math.max(...customers.map(c => c.id)) + 1 : 1,
        name: name,
        phone: phone,
        brand: brand,
        model: model,
        province: province,
        createdAt: new Date().toISOString().split('T')[0]
    };
    
    customers.push(newCustomer);
    
    // ปิด modal และรีเซ็ตฟอร์ม
    const modal = bootstrap.Modal.getInstance(document.getElementById('customerModal'));
    modal.hide();
    
    // อัพเดทข้อมูล
    updateKPICards();
    populateCarSelect();
    showNotification('บันทึกข้อมูลลูกค้าเรียบร้อยแล้ว', 'success');
}

function saveInspection() {
    const carId = parseInt(document.getElementById('carSelect').value);
    const inspectionType = document.getElementById('inspectionType').value;
    const result = document.getElementById('inspectionResult').value;
    const notes = document.getElementById('inspectionNotes').value.trim();

    if (!carId || !inspectionType || !result) {
        showNotification('กรุณากรอกข้อมูลให้ครบถ้วน', 'danger');
        return;
    }

    const newInspection = {
        id: inspections.length > 0 ? Math.max(...inspections.map(i => i.id)) + 1 : 1,
        date: new Date().toLocaleDateString('th-TH'),
        customerId: carId,
        type: inspectionType,
        result: result,
        notes: notes || 'ไม่มีข้อสังเกต',
        inspector: 'ผู้ตรวจระบบ'
    };
    
    inspections.push(newInspection);
    
    // ปิด modal และรีเซ็ตฟอร์ม
    const modal = bootstrap.Modal.getInstance(document.getElementById('inspectionModal'));
    modal.hide();
    
    // อัพเดทข้อมูล
    updateKPICards();
    loadInspectionsTable();
    updateResultsChart();
    showNotification('บันทึกการตรวจเรียบร้อยแล้ว', 'success');
}

// ฟังก์ชัน utility
function getStatusText(status) {
    const statusMap = {
        'passed': 'ผ่าน',
        'conditional': 'ผ่าน (มีเงื่อนไข)',
        'failed': 'ไม่ผ่าน'
    };
    return statusMap[status] || status;
}

function getStatusBadgeClass(status) {
    const classMap = {
        'passed': 'bg-success',
        'conditional': 'bg-warning',
        'failed': 'bg-danger'
    };
    return classMap[status] || 'bg-secondary';
}

function getNotificationIcon(type) {
    const iconMap = {
        'success': 'fa-check-circle',
        'danger': 'fa-exclamation-triangle',
        'warning': 'fa-exclamation-circle',
        'info': 'fa-info-circle'
    };
    return iconMap[type] || 'fa-info-circle';
}

function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    const alert = document.createElement('div');
    alert.className = `alert alert-${type} alert-dismissible fade show`;
    alert.innerHTML = `
        <i class="fas ${getNotificationIcon(type)} me-2"></i>
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    container.appendChild(alert);
    
    // ลบการแจ้งเตือนหลังจาก 5 วินาที
    setTimeout(() => {
        if (alert.parentNode) {
            alert.remove();
        }
    }, 5000);
}

// ฟังก์ชันค้นหาและกรอง
function searchInspections() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    const statusFilter = document.getElementById('filterStatus').value;
    const typeFilter = document.getElementById('filterType').value;
    
    const filteredInspections = inspections.filter(inspection => {
        const customer = customers.find(c => c.id === inspection.customerId);
        if (!customer) return false;
        
        // ค้นหา
        const searchMatch = !searchTerm || 
            customer.name.toLowerCase().includes(searchTerm) ||
            customer.brand.toLowerCase().includes(searchTerm) ||
            customer.model.toLowerCase().includes(searchTerm) ||
            inspection.type.toLowerCase().includes(searchTerm) ||
            getStatusText(inspection.result).toLowerCase().includes(searchTerm);
        
        // กรองสถานะ
        const statusMatch = !statusFilter || inspection.result === statusFilter;
        
        // กรองประเภท
        const typeMatch = !typeFilter || inspection.type === typeFilter;
        
        return searchMatch && statusMatch && typeMatch;
    });
    
    const tbody = document.getElementById('inspectionTableBody');
    tbody.innerHTML = '';
    
    if (filteredInspections.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    <i class="fas fa-search fa-2x mb-3 d-block"></i>
                    ไม่พบข้อมูลที่ตรงกับการค้นหา
                </td>
            </tr>
        `;
        return;
    }
    
    filteredInspections.forEach(inspection => {
        const customer = customers.find(c => c.id === inspection.customerId);
        if (customer) {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${inspection.date}</td>
                <td>${customer.brand} ${customer.model}</td>
                <td>${customer.name}</td>
                <td><span class="status-${inspection.result}">${getStatusText(inspection.result)}</span></td>
                <td><span class="inspection-type-badge type-${inspection.type.replace(/\s+/g, '-')}">${inspection.type}</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="showInspectionHistory(${inspection.customerId})">
                        <i class="fas fa-chart-bar me-1"></i> ดูประวัติ
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        }
    });
    
    showNotification(`พบ ${filteredInspections.length} รายการที่ตรงกับการค้นหา`, 'info');
}

function applyFilters() {
    searchInspections();
}

// ฟังก์ชันดูข้อมูลทั้งหมด
function loadAllInspections() {
    document.getElementById('searchInput').value = '';
    document.getElementById('filterStatus').value = '';
    document.getElementById('filterType').value = '';
    loadInspectionsTable();
    showNotification('แสดงข้อมูลการตรวจทั้งหมด', 'info');
}

// ฟังก์ชันออกรายงาน
function generateReport() {
    const totalPassed = inspections.filter(i => i.result === 'passed').length;
    const totalConditional = inspections.filter(i => i.result === 'conditional').length;
    const totalFailed = inspections.filter(i => i.result === 'failed').length;
    const totalInspections = inspections.length;
    const passRate = totalInspections > 0 ? Math.round((totalPassed / totalInspections) * 100) : 0;

    const reportContent = `
        <div class="report-summary">
            <h6>รายงานสรุปการตรวจสภาพรถ</h6>
            <div class="row text-center mt-3">
                <div class="col-4">
                    <div class="p-3 border rounded">
                        <h3 class="text-success">${totalPassed}</h3>
                        <small>ผ่าน</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="p-3 border rounded">
                        <h3 class="text-warning">${totalConditional}</h3>
                        <small>มีเงื่อนไข</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="p-3 border rounded">
                        <h3 class="text-danger">${totalFailed}</h3>
                        <small>ไม่ผ่าน</small>
                    </div>
                </div>
            </div>
            <div class="row mt-3">
                <div class="col-12">
                    <div class="p-3 bg-light rounded">
                        <strong>สรุปภาพรวม:</strong><br>
                        - การตรวจทั้งหมด: ${totalInspections} ครั้ง<br>
                        - อัตราการผ่าน: ${passRate}%<br>
                        - จำนวนลูกค้า: ${customers.length} คน<br>
                        - จำนวนรถในระบบ: ${customers.length} คัน
                    </div>
                </div>
            </div>
            <div class="row mt-3">
                <div class="col-12">
                    <div class="p-3 border rounded">
                        <strong>สถิติตามประเภทการตรวจ:</strong><br>
                        ${getInspectionTypeStats()}
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('historyModalTitle').textContent = 'รายงานสรุป';
    document.getElementById('historyModalBody').innerHTML = reportContent;
    
    const modal = new bootstrap.Modal(document.getElementById('historyModal'));
    modal.show();
    
    showNotification('สร้างรายงานเรียบร้อยแล้ว', 'success');
}

function getInspectionTypeStats() {
    const typeStats = {};
    
    inspections.forEach(inspection => {
        if (!typeStats[inspection.type]) {
            typeStats[inspection.type] = {
                total: 0,
                passed: 0,
                conditional: 0,
                failed: 0
            };
        }
        
        typeStats[inspection.type].total++;
        typeStats[inspection.type][inspection.result]++;
    });
    
    let statsHTML = '';
    Object.keys(typeStats).forEach(type => {
        const stats = typeStats[type];
        statsHTML += `- ${type}: ${stats.total} ครั้ง (ผ่าน: ${stats.passed}, มีเงื่อนไข: ${stats.conditional}, ไม่ผ่าน: ${stats.failed})<br>`;
    });
    
    return statsHTML || 'ยังไม่มีข้อมูล';
}

// ฟังก์ชันการแจ้งเตือน
function showNotifications() {
    const pendingCount = inspections.filter(i => i.result === 'failed').length;
    const newCustomersCount = customers.filter(c => {
        const customerDate = new Date(c.createdAt);
        const today = new Date();
        return customerDate.toDateString() === today.toDateString();
    }).length;
    
    const todayInspections = inspections.filter(i => {
        const inspectionDate = new Date(i.date.split('/').reverse().join('-'));
        return inspectionDate.toDateString() === new Date().toDateString();
    }).length;
    
    document.getElementById('historyModalTitle').textContent = 'การแจ้งเตือน';
    document.getElementById('historyModalBody').innerHTML = `
        <div class="notifications-list">
            <div class="alert alert-info">
                <i class="fas fa-car me-2"></i>
                <strong>รถรอตรวจ:</strong> มีรถที่ต้องตรวจ ${pendingCount} คัน
            </div>
            <div class="alert alert-warning">
                <i class="fas fa-redo me-2"></i>
                <strong>ตรวจซ้ำ:</strong> มีรถที่ต้องตรวจซ้ำ ${pendingCount} คัน
            </div>
            <div class="alert alert-success">
                <i class="fas fa-user-plus me-2"></i>
                <strong>ลูกค้าใหม่วันนี้:</strong> ${newCustomersCount} คน
            </div>
            <div class="alert alert-primary">
                <i class="fas fa-clipboard-check me-2"></i>
                <strong>การตรวจวันนี้:</strong> ${todayInspections} ครั้ง
            </div>
        </div>
    `;
    
    const modal = new bootstrap.Modal(document.getElementById('historyModal'));
    modal.show();
}

// ฟังก์ชันส่งออกข้อมูล
function exportData() {
    const data = {
        customers: customers,
        inspections: inspections,
        exportDate: new Date().toISOString(),
        version: '1.0'
    };
    
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `car-inspection-data-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    showNotification('ส่งออกข้อมูลเรียบร้อยแล้ว', 'success');
}

// ฟังก์ชันนำเข้าข้อมูล
function importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            if (data.customers && data.inspections) {
                if (confirm('คุณแน่ใจว่าต้องการนำเข้าข้อมูล? ข้อมูลปัจจุบันจะถูกแทนที่!')) {
                    customers = data.customers;
                    inspections = data.inspections;
                    initDashboard();
                    showNotification('นำเข้าข้อมูลเรียบร้อยแล้ว', 'success');
                }
            } else {
                showNotification('ไฟล์ข้อมูลไม่ถูกต้อง', 'danger');
            }
        } catch (error) {
            showNotification('ไม่สามารถอ่านไฟล์ได้', 'danger');
        }
    };
    reader.readAsText(file);
}

// ฟังก์ชันคู่มือการใช้งาน
function loadHelpContent() {
    const helpContent = document.getElementById('helpContent');
    helpContent.innerHTML = `
        <section id="basic">
            <h4>🟢 พื้นฐานการใช้งาน</h4>
            <div class="card mb-3">
                <div class="card-body">
                    <h6>การเข้าสู่ระบบ</h6>
                    <p>ระบบนี้ไม่ต้องการการล็อกอิน สามารถใช้งานได้ทันที</p>
                </div>
            </div>
            <div class="card mb-3">
                <div class="card-body">
                    <h6>Dashboard หลัก</h6>
                    <ul>
                        <li><strong>KPI Cards:</strong> แสดงข้อมูลสรุปจำนวนลูกค้าและการตรวจ</li>
                        <li><strong>การดำเนินการด่วน:</strong> ปุ่มใช้งานหลักต่างๆ</li>
                        <li><strong>รายการตรวจล่าสุด:</strong> แสดงประวัติการตรวจ 5 รายการล่าสุด</li>
                        <li><strong>กราฟวิเคราะห์:</strong> แสดงสถิติการทำงาน</li>
                    </ul>
                </div>
            </div>
        </section>
    `;
}

function loadTipsContent() {
    const tipsContent = document.getElementById('tipsContent');
    tipsContent.innerHTML = `
        <div class="alert alert-info">
            <h6><i class="fas fa-info-circle me-2"></i>เคล็ดลับการใช้งาน</h6>
            ระบบนี้ออกแบบมาเพื่อให้ใช้งานง่ายและมีประสิทธิภาพ
        </div>

        <div class="tips-section">
            <h6>🎯 เทคนิคการบันทึกข้อมูล</h6>
            <div class="card mb-3">
                <div class="card-body">
                    <ul>
                        <li><strong>บันทึกลูกค้าก่อน:</strong> ต้องมีข้อมูลลูกค้าก่อนจึงจะบันทึกการตรวจได้</li>
                        <li><strong>ใช้ประเภทการตรวจให้ถูกต้อง:</strong> เลือกประเภทการตรวจให้เหมาะสมกับงาน</li>
                        <li><strong>บันทึกรายละเอียด:</strong> กรอกรายละเอียดการตรวจให้ชัดเจน</li>
                    </ul>
                </div>
            </div>
        </div>

        <div class="tips-section">
            <h6>📈 การวิเคราะห์ข้อมูล</h6>
            <div class="card mb-3">
                <div class="card-body">
                    <ul>
                        <li><strong>ดูกราฟสัดส่วนผลการตรวจ:</strong> ใช้วิเคราะห์คุณภาพการบริการ</li>
                        <li><strong>ตรวจสอบรถรอตรวจ:</strong> ติดตามรถที่ต้องตรวจซ้ำ</li>
                        <li><strong>ใช้รายงานสรุป:</strong> ดูภาพรวมการทำงานรายเดือน</li>
                    </ul>
                </div>
            </div>
        </div>
    `;
}

function showHelpGuide() {
    const modal = new bootstrap.Modal(document.getElementById('helpModal'));
    modal.show();
}

function showSystemTips() {
    const modal = new bootstrap.Modal(document.getElementById('tipsModal'));
    modal.show();
}

function switchHelpSection(section) {
    // อัพเดท active state ของเมนู
    const menuItems = document.querySelectorAll('#helpMenu .list-group-item');
    menuItems.forEach(item => item.classList.remove('active'));
    event.target.classList.add('active');
    
    // โหลดเนื้อหาตาม section
    loadHelpSection(section);
}

function loadHelpSection(section) {
    const helpContent = document.getElementById('helpContent');
    let content = '';
    
    switch(section) {
        case 'basic':
            content = `
                <h4>🟢 พื้นฐานการใช้งาน</h4>
                <div class="card mb-3">
                    <div class="card-body">
                        <h6>การเข้าสู่ระบบ</h6>
                        <p>ระบบนี้ไม่ต้องการการล็อกอิน สามารถใช้งานได้ทันที</p>
                    </div>
                </div>
                <div class="card mb-3">
                    <div class="card-body">
                        <h6>Dashboard หลัก</h6>
                        <ul>
                            <li><strong>KPI Cards:</strong> แสดงข้อมูลสรุปจำนวนลูกค้าและการตรวจ</li>
                            <li><strong>การดำเนินการด่วน:</strong> ปุ่มใช้งานหลักต่างๆ</li>
                            <li><strong>รายการตรวจล่าสุด:</strong> แสดงประวัติการตรวจ 5 รายการล่าสุด</li>
                            <li><strong>กราฟวิเคราะห์:</strong> แสดงสถิติการทำงาน</li>
                        </ul>
                    </div>
                </div>
            `;
            break;
        case 'customer':
            content = `
                <h4>👥 การจัดการลูกค้า</h4>
                <div class="card mb-3">
                    <div class="card-body">
                        <h6>การเพิ่มลูกค้าใหม่</h6>
                        <ol>
                            <li>คลิกปุ่ม <span class="badge bg-primary">เพิ่มลูกค้า/รถใหม่</span></li>
                            <li>กรอกข้อมูลให้ครบถ้วน</li>
                            <li>คลิก <span class="badge bg-success">บันทึก</span></li>
                        </ol>
                    </div>
                </div>
            `;
            break;
        case 'inspection':
            content = `
                <h4>🔧 การบันทึกการตรวจ</h4>
                <div class="card mb-3">
                    <div class="card-body">
                        <h6>ขั้นตอนการบันทึกการตรวจ</h6>
                        <ol>
                            <li>คลิกปุ่ม <span class="badge bg-primary">บันทึกการตรวจใหม่</span></li>
                            <li>เลือกรถจากรายการ</li>
                            <li>เลือกประเภทการตรวจ</li>
                            <li>เลือกผลการตรวจ</li>
                            <li>บันทึกรายละเอียดเพิ่มเติม</li>
                            <li>คลิก <span class="badge bg-success">บันทึกการตรวจ</span></li>
                        </ol>
                    </div>
                </div>
            `;
            break;
        case 'report':
            content = `
                <h4>📊 การออกรายงาน</h4>
                <div class="card mb-3">
                    <div class="card-body">
                        <h6>การสร้างรายงานสรุป</h6>
                        <ul>
                            <li>คลิกปุ่ม <span class="badge bg-primary">ออกรายงาน</span></li>
                            <li>ระบบจะแสดงรายงานสรุปอัตโนมัติ</li>
                        </ul>
                    </div>
                </div>
            `;
            break;
        case 'shortcuts':
            content = `
                <h4>⌨️ คีย์ลัด</h4>
                <div class="card">
                    <div class="card-body">
                        <table class="table table-sm">
                            <thead>
                                <tr>
                                    <th>คีย์ลัด</th>
                                    <th>ความหมาย</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td><kbd>Ctrl</kbd> + <kbd>N</kbd></td>
                                    <td>เพิ่มลูกค้าใหม่</td>
                                </tr>
                                <tr>
                                    <td><kbd>Ctrl</kbd> + <kbd>I</kbd></td>
                                    <td>บันทึกการตรวจใหม่</td>
                                </tr>
                                <tr>
                                    <td><kbd>Ctrl</kbd> + <kbd>R</kbd></td>
                                    <td>ออกรายงาน</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
            break;
    }
    
    helpContent.innerHTML = content;
}

function printHelpGuide() {
    window.print();
}

function showWelcomeTips() {
    const hasSeenTips = localStorage.getItem('hasSeenTips');
    
    if (!hasSeenTips) {
        setTimeout(() => {
            showQuickTip('ยินดีต้อนรับ! คลิกปุ่มคำแนะนำระบบเพื่อดูวิธีการใช้งาน', 'info');
            localStorage.setItem('hasSeenTips', 'true');
        }, 2000);
    }
}

function showQuickTip(message, type = 'info') {
    const tip = document.createElement('div');
    tip.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    tip.style.cssText = `
        top: 80px;
        right: 20px;
        z-index: 1060;
        min-width: 300px;
        max-width: 400px;
    `;
    tip.innerHTML = `
        <i class="fas fa-lightbulb me-2"></i>
        <strong>คำแนะนำ:</strong> ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(tip);
    
    setTimeout(() => {
        if (tip.parentNode) {
            tip.remove();
        }
    }, 5000);
}

// Real-time updates simulation
function setupRealTimeUpdates() {
    setInterval(() => {
        // อัพเดทข้อมูลทุก 30 วินาที
        updateKPICards();
    }, 30000);
}

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    if (e.ctrlKey) {
        switch(e.key) {
            case 'n':
                e.preventDefault();
                showAddCustomerForm();
                break;
            case 'i':
                e.preventDefault();
                showNewInspectionForm();
                break;
            case 'r':
                e.preventDefault();
                generateReport();
                break;
        }
    }
});
