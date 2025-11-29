// ========== DATA STORAGE ==========
let users = JSON.parse(localStorage.getItem('medconnect_users')) || [
    { id: 1, name: 'Admin User', email: 'admin@medconnect.com', password: 'admin123', role: 'Admin', registrationDate: new Date().toISOString() },
    { id: 2, name: 'Dr. Smith', email: 'dr.smith@medconnect.com', password: 'doctor123', role: 'Doctor', registrationDate: new Date().toISOString() },
    { id: 3, name: 'John Doe', email: 'john@example.com', password: 'patient123', role: 'Patient', registrationDate: new Date().toISOString() },
    { id: 4, name: 'Pharmacist Jane', email: 'jane@pharmacy.com', password: 'pharma123', role: 'Pharmacist', registrationDate: new Date().toISOString() }
];

let appointments = JSON.parse(localStorage.getItem('medconnect_appointments')) || [];
let prescriptions = JSON.parse(localStorage.getItem('medconnect_prescriptions')) || [];
let currentUser = JSON.parse(sessionStorage.getItem('medconnect_currentUser')) || null;

// ========== UTILITY FUNCTIONS ==========
function saveToStorage() {
    localStorage.setItem('medconnect_users', JSON.stringify(users));
    localStorage.setItem('medconnect_appointments', JSON.stringify(appointments));
    localStorage.setItem('medconnect_prescriptions', JSON.stringify(prescriptions));
}

function setCurrentUser(user) {
    currentUser = user;
    sessionStorage.setItem('medconnect_currentUser', JSON.stringify(user));
    updateNavigation();
}

function clearCurrentUser() {
    currentUser = null;
    sessionStorage.removeItem('medconnect_currentUser');
    updateNavigation();
}

function updateNavigation() {
    const loginNav = document.getElementById('loginNav');
    const registerNav = document.getElementById('registerNav');
    const logoutNav = document.getElementById('logoutNav');
    
    if (currentUser) {
        loginNav.style.display = 'none';
        registerNav.style.display = 'none';
        logoutNav.style.display = 'block';
    } else {
        loginNav.style.display = 'block';
        registerNav.style.display = 'block';
        logoutNav.style.display = 'none';
    }
}

// ========== PAGE NAVIGATION ==========
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId + 'Page').classList.add('active');
    
    if (pageId === 'dashboard' && currentUser) {
        initializeDashboard();
    }
}

function toggleMenu() {
    const navMenu = document.getElementById('navMenu');
    navMenu.classList.toggle('active');
}

// ========== AUTHENTICATION ==========
function handleRegister(event) {
    event.preventDefault();
    
    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const role = document.getElementById('registerRole').value;
    const messageDiv = document.getElementById('registerMessage');
    
    // Clear previous messages
    messageDiv.className = 'message';
    messageDiv.textContent = '';
    
    // Validation
    if (!name || !email || !password || !confirmPassword || !role) {
        showMessage(messageDiv, 'All fields are required.', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showMessage(messageDiv, 'Passwords do not match.', 'error');
        return;
    }
    
    if (password.length < 6) {
        showMessage(messageDiv, 'Password must be at least 6 characters long.', 'error');
        return;
    }
    
    if (users.some(u => u.email === email)) {
        showMessage(messageDiv, 'Email already registered.', 'error');
        return;
    }
    
    // Create new user
    const newUser = {
        id: Date.now(),
        name,
        email,
        password,
        role,
        registrationDate: new Date().toISOString()
    };
    
    users.push(newUser);
    saveToStorage();
    
    showMessage(messageDiv, 'Registration successful! You can now login.', 'success');
    document.getElementById('registerForm').reset();
}

function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const messageDiv = document.getElementById('loginMessage');
    
    messageDiv.className = 'message';
    messageDiv.textContent = '';
    
    if (!email || !password) {
        showMessage(messageDiv, 'Please fill all fields.', 'error');
        return;
    }
    
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) {
        showMessage(messageDiv, 'Invalid email or password.', 'error');
        return;
    }
    
    setCurrentUser(user);
    document.getElementById('loginForm').reset();
    showPage('dashboard');
}

function logout() {
    clearCurrentUser();
    showPage('home');
}

function showMessage(element, message, type) {
    element.className = `message ${type}`;
    element.textContent = message;
}

// ========== DASHBOARD ==========
function initializeDashboard() {
    if (!currentUser) {
        showPage('home');
        return;
    }
    
    // Update user info
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userRole').textContent = currentUser.role;
    
    // Show/hide navigation based on role
    updateDashboardNavigation();
    
    // Load dashboard data
    updateDashboardStats();
    loadDoctorOptions();
    loadPatientOptions();
    
    // Show default section
    showDashboardSection('overview');
}

function updateDashboardNavigation() {
    const usersNav = document.getElementById('usersNav');
    
    // Show user management only for admin
    if (currentUser.role === 'Admin') {
        usersNav.style.display = 'block';
    } else {
        usersNav.style.display = 'none';
    }
}

function showDashboardSection(sectionId) {
    // Update navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Show section
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId + 'Section').classList.add('active');
    
    // Load section-specific data
    switch(sectionId) {
        case 'appointments':
            loadAppointments();
            break;
        case 'prescriptions':
            loadPrescriptions();
            break;
        case 'records':
            loadMedicalRecords();
            break;
        case 'users':
            loadUsers();
            break;
        case 'consultation':
            initializeConsultation();
            break;
    }
}

function updateDashboardStats() {
    const totalAppointments = appointments.filter(apt => {
        if (currentUser.role === 'Patient') return apt.patientEmail === currentUser.email;
        if (currentUser.role === 'Doctor') return apt.doctorEmail === currentUser.email;
        return true;
    }).length;
    
    const totalPrescriptions = prescriptions.filter(presc => {
        if (currentUser.role === 'Patient') return presc.patientEmail === currentUser.email;
        if (currentUser.role === 'Doctor') return presc.doctorEmail === currentUser.email;
        if (currentUser.role === 'Pharmacist') return true;
        return true;
    }).length;
    
    document.getElementById('totalAppointments').textContent = totalAppointments;
    document.getElementById('totalPrescriptions').textContent = totalPrescriptions;
    document.getElementById('totalUsers').textContent = users.length;
}

// ========== APPOINTMENTS ==========
function loadAppointments() {
    const bookCard = document.getElementById('bookAppointmentCard');
    
    // Show booking form only for patients
    if (currentUser.role === 'Patient') {
        bookCard.style.display = 'block';
        setMinDate();
    } else {
        bookCard.style.display = 'none';
    }
    
    renderAppointmentsTable();
}

function setMinDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('appointmentDate').min = today;
}

function loadDoctorOptions() {
    const doctorSelect = document.getElementById('doctorSelect');
    if (!doctorSelect) return;
    
    doctorSelect.innerHTML = '<option value="">Choose a doctor</option>';
    
    const doctors = users.filter(u => u.role === 'Doctor');
    doctors.forEach(doctor => {
        const option = document.createElement('option');
        option.value = doctor.email;
        option.textContent = doctor.name;
        doctorSelect.appendChild(option);
    });
}

function bookAppointment(event) {
    event.preventDefault();
    
    const doctorEmail = document.getElementById('doctorSelect').value;
    const date = document.getElementById('appointmentDate').value;
    const time = document.getElementById('appointmentTime').value;
    const type = document.getElementById('appointmentType').value;
    const reason = document.getElementById('appointmentReason').value.trim();
    const messageDiv = document.getElementById('appointmentMessage');
    
    if (!doctorEmail || !date || !time || !type || !reason) {
        showMessage(messageDiv, 'All fields are required.', 'error');
        return;
    }
    
    const doctor = users.find(u => u.email === doctorEmail);
    const appointmentDateTime = new Date(`${date}T${time}`);
    const now = new Date();
    
    if (appointmentDateTime <= now) {
        showMessage(messageDiv, 'Appointment must be scheduled for a future date and time.', 'error');
        return;
    }
    
    const newAppointment = {
        id: Date.now(),
        patientName: currentUser.name,
        patientEmail: currentUser.email,
        doctorName: doctor.name,
        doctorEmail: doctor.email,
        date,
        time,
        type,
        reason,
        status: 'Pending',
        createdAt: new Date().toISOString()
    };
    
    appointments.push(newAppointment);
    saveToStorage();
    
    showMessage(messageDiv, 'Appointment booked successfully!', 'success');
    document.getElementById('appointmentForm').reset();
    renderAppointmentsTable();
    updateDashboardStats();
}

function renderAppointmentsTable() {
    const tbody = document.getElementById('appointmentsTableBody');
    tbody.innerHTML = '';
    
    let userAppointments = appointments;
    
    // Filter appointments based on user role
    if (currentUser.role === 'Patient') {
        userAppointments = appointments.filter(apt => apt.patientEmail === currentUser.email);
    } else if (currentUser.role === 'Doctor') {
        userAppointments = appointments.filter(apt => apt.doctorEmail === currentUser.email);
    }
    
    userAppointments.sort((a, b) => new Date(`${b.date}T${b.time}`) - new Date(`${a.date}T${a.time}`));
    
    userAppointments.forEach(appointment => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${appointment.patientName}</td>
            <td>${appointment.doctorName}</td>
            <td>${formatDate(appointment.date)}</td>
            <td>${formatTime(appointment.time)}</td>
            <td>${appointment.type}</td>
            <td><span class="status ${appointment.status.toLowerCase()}">${appointment.status}</span></td>
            <td>
                ${getAppointmentActions(appointment)}
                ${appointment.status === 'Confirmed' ? `<button class="btn btn-info btn-sm" onclick="joinConsultation(${appointment.id})"><i class="fas fa-video"></i> Join Call</button>` : ''}
            </td>
        `;
        tbody.appendChild(row);
    });
}

function getAppointmentActions(appointment) {
    let actions = '';
    
    if (currentUser.role === 'Doctor' && appointment.status === 'Pending') {
        actions += `<button class="btn btn-success btn-sm" onclick="updateAppointmentStatus(${appointment.id}, 'Confirmed')">Confirm</button>`;
        actions += `<button class="btn btn-info btn-sm" onclick="completeAppointment(${appointment.id})">Complete</button>`;
    }
    
    if (currentUser.role === 'Patient' && appointment.status === 'Pending') {
        actions += `<button class="btn btn-danger btn-sm" onclick="cancelAppointment(${appointment.id})">Cancel</button>`;
    }
    
    if (currentUser.role === 'Admin') {
        actions += `<button class="btn btn-danger btn-sm" onclick="deleteAppointment(${appointment.id})">Delete</button>`;
    }
    
    return actions || 'No actions available';
}

function updateAppointmentStatus(id, status) {
    const appointment = appointments.find(apt => apt.id === id);
    if (appointment) {
        appointment.status = status;
        saveToStorage();
        renderAppointmentsTable();
        updateDashboardStats();
    }
}

function completeAppointment(id) {
    updateAppointmentStatus(id, 'Completed');
}

function cancelAppointment(id) {
    updateAppointmentStatus(id, 'Cancelled');
}

function deleteAppointment(id) {
    if (confirm('Are you sure you want to delete this appointment?')) {
        appointments = appointments.filter(apt => apt.id !== id);
        saveToStorage();
        renderAppointmentsTable();
        updateDashboardStats();
    }
}

// ========== PRESCRIPTIONS ==========
function loadPrescriptions() {
    const createCard = document.getElementById('createPrescriptionCard');
    
    // Show prescription form only for doctors
    if (currentUser.role === 'Doctor') {
        createCard.style.display = 'block';
        loadPatientOptions();
        setCurrentDate();
    } else {
        createCard.style.display = 'none';
    }
    
    renderPrescriptionsTable();
}

function setCurrentDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('prescriptionDate').value = today;
}

function loadPatientOptions() {
    const patientSelect = document.getElementById('prescriptionPatient');
    if (!patientSelect) return;
    
    patientSelect.innerHTML = '<option value="">Select patient</option>';
    
    const patients = users.filter(u => u.role === 'Patient');
    patients.forEach(patient => {
        const option = document.createElement('option');
        option.value = patient.email;
        option.textContent = patient.name;
        patientSelect.appendChild(option);
    });
}

function createPrescription(event) {
    event.preventDefault();
    
    const patientEmail = document.getElementById('prescriptionPatient').value;
    const date = document.getElementById('prescriptionDate').value;
    const medications = document.getElementById('medications').value.trim();
    const notes = document.getElementById('prescriptionNotes').value.trim();
    const messageDiv = document.getElementById('prescriptionMessage');
    
    if (!patientEmail || !date || !medications) {
        showMessage(messageDiv, 'Patient, date, and medications are required.', 'error');
        return;
    }
    
    const patient = users.find(u => u.email === patientEmail);
    
    const newPrescription = {
        id: Date.now(),
        patientName: patient.name,
        patientEmail: patient.email,
        doctorName: currentUser.name,
        doctorEmail: currentUser.email,
        date,
        medications,
        notes,
        status: 'Active',
        createdAt: new Date().toISOString()
    };
    
    prescriptions.push(newPrescription);
    saveToStorage();
    
    showMessage(messageDiv, 'Prescription created successfully!', 'success');
    document.getElementById('prescriptionForm').reset();
    setCurrentDate();
    renderPrescriptionsTable();
    updateDashboardStats();
}

function renderPrescriptionsTable() {
    const tbody = document.getElementById('prescriptionsTableBody');
    tbody.innerHTML = '';
    
    let userPrescriptions = prescriptions;
    
    // Filter prescriptions based on user role
    if (currentUser.role === 'Patient') {
        userPrescriptions = prescriptions.filter(presc => presc.patientEmail === currentUser.email);
    } else if (currentUser.role === 'Doctor') {
        userPrescriptions = prescriptions.filter(presc => presc.doctorEmail === currentUser.email);
    }
    
    userPrescriptions.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    userPrescriptions.forEach(prescription => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${prescription.patientName}</td>
            <td>${prescription.doctorName}</td>
            <td>${formatDate(prescription.date)}</td>
            <td>${prescription.medications.substring(0, 50)}${prescription.medications.length > 50 ? '...' : ''}</td>
            <td><span class="status ${prescription.status.toLowerCase()}">${prescription.status}</span></td>
            <td>
                ${getPrescriptionActions(prescription)}
            </td>
        `;
        tbody.appendChild(row);
    });
}

function getPrescriptionActions(prescription) {
    let actions = '';
    
    if (currentUser.role === 'Pharmacist' && prescription.status === 'Active') {
        actions += `<button class="btn btn-info btn-sm" onclick="dispensePrescription(${prescription.id})">Dispense</button>`;
    }
    
    if (currentUser.role === 'Doctor' && prescription.doctorEmail === currentUser.email) {
        actions += `<button class="btn btn-secondary btn-sm" onclick="viewPrescription(${prescription.id})">View</button>`;
    }
    
    if (currentUser.role === 'Admin') {
        actions += `<button class="btn btn-danger btn-sm" onclick="deletePrescription(${prescription.id})">Delete</button>`;
    }
    
    return actions || 'No actions available';
}

function dispensePrescription(id) {
    const prescription = prescriptions.find(presc => presc.id === id);
    if (prescription) {
        prescription.status = 'Dispensed';
        prescription.dispensedBy = currentUser.name;
        prescription.dispensedAt = new Date().toISOString();
        saveToStorage();
        renderPrescriptionsTable();
        updateDashboardStats();
    }
}

function viewPrescription(id) {
    const prescription = prescriptions.find(presc => presc.id === id);
    if (prescription) {
        alert(`Prescription Details:\n\nPatient: ${prescription.patientName}\nDate: ${formatDate(prescription.date)}\nMedications: ${prescription.medications}\nNotes: ${prescription.notes || 'None'}`);
    }
}

function deletePrescription(id) {
    if (confirm('Are you sure you want to delete this prescription?')) {
        prescriptions = prescriptions.filter(presc => presc.id !== id);
        saveToStorage();
        renderPrescriptionsTable();
        updateDashboardStats();
    }
}

// ========== MEDICAL RECORDS ==========
function loadMedicalRecords() {
    document.getElementById('patientName').textContent = currentUser.name;
    document.getElementById('patientEmail').textContent = currentUser.email;
    document.getElementById('patientRole').textContent = currentUser.role;
}

async function loadLabReports() {
    const reportsDiv = document.getElementById('labReports');
    reportsDiv.innerHTML = '<p>Loading lab reports...</p>';
    
    try {
        // Simulate API call with JSONPlaceholder
        const response = await fetch('https://jsonplaceholder.typicode.com/posts?_limit=5');
        const data = await response.json();
        
        const reportsList = document.createElement('ul');
        data.forEach(item => {
            const listItem = document.createElement('li');
            listItem.innerHTML = `
                <strong>Lab Report #${item.id}</strong><br>
                <small>Test: ${item.title}</small><br>
                <small>Date: ${new Date().toLocaleDateString()}</small>
            `;
            reportsList.appendChild(listItem);
        });
        
        reportsDiv.innerHTML = '<h4>Recent Lab Reports</h4>';
        reportsDiv.appendChild(reportsList);
    } catch (error) {
        reportsDiv.innerHTML = '<p>Unable to load lab reports. Please check your internet connection.</p>';
    }
}

// ========== USER MANAGEMENT (Admin) ==========
function loadUsers() {
    if (currentUser.role !== 'Admin') return;
    
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';
    
    users.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>${user.role}</td>
            <td>${formatDate(user.registrationDate.split('T')[0])}</td>
            <td>
                ${user.email === 'admin@medconnect.com' ? 'Protected' : `<button class="btn btn-danger btn-sm" onclick="deleteUser(${user.id})">Delete</button>`}
            </td>
        `;
        tbody.appendChild(row);
    });
}

function deleteUser(id) {
    if (confirm('Are you sure you want to delete this user?')) {
        users = users.filter(u => u.id !== id);
        saveToStorage();
        loadUsers();
        updateDashboardStats();
    }
}

function joinConsultation(appointmentId) {
    const appointment = appointments.find(apt => apt.id === appointmentId);
    if (appointment && appointment.status === 'Confirmed') {
        showDashboardSection('consultation');
        setTimeout(() => {
            updateCallStatus(`Ready to join consultation with ${appointment.doctorName}`);
        }, 500);
    }
}

// ========== UTILITY FUNCTIONS ==========
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatTime(timeString) {
    const [hours, minutes] = timeString.split(':');
    const date = new Date();
    date.setHours(parseInt(hours), parseInt(minutes));
    return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
}

// ========== INITIALIZATION ==========
document.addEventListener('DOMContentLoaded', function() {
    updateNavigation();
    
    // Set minimum date for appointment booking
    const appointmentDate = document.getElementById('appointmentDate');
    if (appointmentDate) {
        setMinDate();
    }
    
    // Initialize dashboard if user is logged in
    if (currentUser) {
        showPage('dashboard');
    } else {
        showPage('home');
    }
});

// ========== VIDEO CONSULTATION ==========
let localStream = null;
let remoteStream = null;
let peerConnection = null;
let isCallActive = false;
let callStartTime = null;
let callTimer = null;
let isMuted = false;
let isVideoEnabled = true;

const configuration = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
    ]
};

function initializeConsultation() {
    // Reset call state
    resetCallState();
    updateCallStatus('Ready to start consultation');
}

async function startCall() {
    try {
        await initializeMedia(true);
        await createPeerConnection();
        updateCallButtons(true);
        updateCallStatus('Calling...', 'calling');
        startCallTimer();
    } catch (error) {
        console.error('Error starting video call:', error);
        updateCallStatus('Failed to start call. Please check camera/microphone permissions.');
    }
}

async function startAudioCall() {
    try {
        await initializeMedia(false);
        await createPeerConnection();
        updateCallButtons(true);
        updateCallStatus('Audio call active', 'connected');
        startCallTimer();
    } catch (error) {
        console.error('Error starting audio call:', error);
        updateCallStatus('Failed to start call. Please check microphone permissions.');
    }
}

async function initializeMedia(includeVideo) {
    const constraints = {
        audio: true,
        video: includeVideo
    };
    
    localStream = await navigator.mediaDevices.getUserMedia(constraints);
    document.getElementById('localVideo').srcObject = localStream;
    
    isVideoEnabled = includeVideo;
    updateVideoToggleButton();
}

async function createPeerConnection() {
    peerConnection = new RTCPeerConnection(configuration);
    
    // Add local stream tracks
    localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, localStream);
    });
    
    // Handle remote stream
    peerConnection.ontrack = (event) => {
        remoteStream = event.streams[0];
        document.getElementById('remoteVideo').srcObject = remoteStream;
        document.getElementById('remoteLabel').textContent = 'Connected User';
        updateCallStatus('Call connected', 'connected');
    };
    
    // Simulate connection for demo (in real app, use signaling server)
    setTimeout(() => {
        simulateRemoteConnection();
    }, 2000);
}

function simulateRemoteConnection() {
    // Simulate remote user joining (for demo purposes)
    const remoteVideo = document.getElementById('remoteVideo');
    remoteVideo.srcObject = localStream; // Mirror local stream as demo
    document.getElementById('remoteLabel').textContent = 'Dr. Smith (Demo)';
    updateCallStatus('Call connected', 'connected');
}

function endCall() {
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
    }
    
    if (peerConnection) {
        peerConnection.close();
    }
    
    resetCallState();
    updateCallButtons(false);
    updateCallStatus('Call ended');
    stopCallTimer();
    
    // Clear video elements
    document.getElementById('localVideo').srcObject = null;
    document.getElementById('remoteVideo').srcObject = null;
    document.getElementById('remoteLabel').textContent = 'Waiting for connection...';
}

function toggleMute() {
    if (localStream) {
        const audioTrack = localStream.getAudioTracks()[0];
        if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled;
            isMuted = !audioTrack.enabled;
            updateMuteButton();
        }
    }
}

function toggleVideo() {
    if (localStream) {
        const videoTrack = localStream.getVideoTracks()[0];
        if (videoTrack) {
            videoTrack.enabled = !videoTrack.enabled;
            isVideoEnabled = videoTrack.enabled;
            updateVideoToggleButton();
        }
    }
}

function shareScreen() {
    if (!isCallActive) {
        alert('Please start a call first to share screen.');
        return;
    }
    
    navigator.mediaDevices.getDisplayMedia({ video: true })
        .then(stream => {
            const videoTrack = stream.getVideoTracks()[0];
            const sender = peerConnection.getSenders().find(s => 
                s.track && s.track.kind === 'video'
            );
            
            if (sender) {
                sender.replaceTrack(videoTrack);
            }
            
            videoTrack.onended = () => {
                // Return to camera when screen sharing ends
                const cameraStream = localStream.getVideoTracks()[0];
                if (sender && cameraStream) {
                    sender.replaceTrack(cameraStream);
                }
            };
            
            updateCallStatus('Screen sharing active', 'connected');
        })
        .catch(error => {
            console.error('Error sharing screen:', error);
            alert('Screen sharing not supported or permission denied.');
        });
}

function takeSnapshot() {
    const video = document.getElementById('localVideo');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    
    // Create download link
    const link = document.createElement('a');
    link.download = `consultation-snapshot-${new Date().getTime()}.png`;
    link.href = canvas.toDataURL();
    link.click();
    
    updateCallStatus('Snapshot saved', 'connected');
}

function updateCallButtons(callActive) {
    isCallActive = callActive;
    
    document.getElementById('startCallBtn').style.display = callActive ? 'none' : 'inline-flex';
    document.getElementById('startAudioBtn').style.display = callActive ? 'none' : 'inline-flex';
    document.getElementById('endCallBtn').style.display = callActive ? 'inline-flex' : 'none';
    document.getElementById('muteBtn').style.display = callActive ? 'inline-flex' : 'none';
    document.getElementById('videoToggleBtn').style.display = callActive ? 'inline-flex' : 'none';
}

function updateCallStatus(message, className = '') {
    const statusDiv = document.getElementById('callStatus');
    statusDiv.textContent = message;
    statusDiv.className = className;
}

function updateMuteButton() {
    const muteBtn = document.getElementById('muteBtn');
    muteBtn.innerHTML = isMuted ? 
        '<i class="fas fa-microphone-slash"></i> Unmute' : 
        '<i class="fas fa-microphone"></i> Mute';
}

function updateVideoToggleButton() {
    const videoBtn = document.getElementById('videoToggleBtn');
    videoBtn.innerHTML = isVideoEnabled ? 
        '<i class="fas fa-video-slash"></i> Video Off' : 
        '<i class="fas fa-video"></i> Video On';
}

function startCallTimer() {
    callStartTime = new Date();
    document.getElementById('callDuration').style.display = 'block';
    
    callTimer = setInterval(() => {
        const elapsed = new Date() - callStartTime;
        const minutes = Math.floor(elapsed / 60000);
        const seconds = Math.floor((elapsed % 60000) / 1000);
        document.getElementById('duration').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }, 1000);
}

function stopCallTimer() {
    if (callTimer) {
        clearInterval(callTimer);
        callTimer = null;
    }
    document.getElementById('callDuration').style.display = 'none';
}

function resetCallState() {
    localStream = null;
    remoteStream = null;
    peerConnection = null;
    isCallActive = false;
    callStartTime = null;
    isMuted = false;
    isVideoEnabled = true;
}

// ========== DEMO FUNCTIONS ==========
function showDemo() {
    alert('Demo video would open here. This showcases the platform\'s key features including:\n\n• HD Video Consultations\n• Smart E-Prescriptions\n• Advanced Analytics\n• Enterprise Security\n\nContact our sales team for a personalized demo!');
}

// ========== EVENT LISTENERS ==========
window.addEventListener('load', function() {
    // Add click event listeners for dashboard navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            const section = this.getAttribute('onclick').match(/'([^']+)'/)[1];
            showDashboardSection(section);
        });
    });
});