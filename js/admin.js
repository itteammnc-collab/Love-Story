// Admin Panel JavaScript

// State management
let currentUser = null;
let storyData = [];
let photosData = [];

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initApp();
});

async function initApp() {
    // Check authentication
    const auth = checkAuth();
    const path = window.location.pathname;
    const isAdminPage = path.includes('admin/');
    const isLoginPage = path.includes('login.html');

    // Redirect to login if accessing admin pages without auth (except login page)
    if (!auth && isAdminPage && !isLoginPage) {
        window.location.href = 'login.html';
        return;
    }

    // Setup event listeners
    setupEventListeners();

    // Load data
    await loadAllData();

    // Update UI if on dashboard
    if (auth && path.includes('index.html')) {
        updateDashboard();
    }
}

// Authentication
function checkAuth() {
    const stored = localStorage.getItem('loveStory_admin');
    if (stored) {
        try {
            const userData = JSON.parse(stored);
            currentUser = userData;
            document.getElementById('admin-user') && (document.getElementById('admin-user').textContent = userData.username);
            return true;
        } catch (e) {
            return false;
        }
    }
    return false;
}

function login(username, password) {
    // Simple authentication (in production, use server-side auth)
    const validUsers = [
        { username: 'admin', password: 'love2026' },
        { username: 'Emma', password: 'love2026' },
        { username: 'Jacob', password: 'love2026' }
    ];

    const user = validUsers.find(u => u.username === username && u.password === password);

    if (user) {
        currentUser = { username: user.username, loginTime: new Date().toISOString() };
        localStorage.setItem('loveStory_admin', JSON.stringify(currentUser));
        showNotification('Welcome back, ' + user.username + '!', 'success');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
        return true;
    } else {
        showNotification('Invalid credentials', 'error');
        return false;
    }
}

function logout() {
    localStorage.removeItem('loveStory_admin');
    currentUser = null;
    showNotification('Logged out successfully', 'info');
    setTimeout(() => {
        window.location.href = 'login.html';
    }, 1000);
}

// Data Loading
async function loadAllData() {
    await loadStoryData();
    await loadPhotosData();
}

async function loadStoryData() {
    // First, try to load from localStorage (saved by admin)
    const stored = localStorage.getItem('loveStory_story');
    if (stored) {
        storyData = JSON.parse(stored);
        return;
    }

    // Otherwise, fetch from default JSON file
    try {
        const response = await fetch('../data/story.json');
        storyData = await response.json();
    } catch (error) {
        console.error('Error loading story:', error);
        storyData = getDefaultStoryData();
        saveStoryData();
    }
}

async function loadPhotosData() {
    // First, try to load from localStorage (saved by admin)
    const stored = localStorage.getItem('loveStory_photos');
    if (stored) {
        photosData = JSON.parse(stored);
        return;
    }

    // Otherwise, fetch from default JSON file
    try {
        const response = await fetch('../data/photos.json');
        photosData = await response.json();
    } catch (error) {
        console.error('Error loading photos:', error);
        photosData = getDefaultPhotosData();
        savePhotosData();
    }
}

function saveStoryData() {
    localStorage.setItem('loveStory_story', JSON.stringify(storyData));
    // In a real static site with API, you'd send this to server
    // For demo, we only use localStorage
}

function savePhotosData() {
    localStorage.setItem('loveStory_photos', JSON.stringify(photosData));
}

// Dashboard updates
function updateDashboard() {
    updateStats();
    loadStoryTable();
    loadAdminGallery();
    loadRecentActivity();
}

function updateStats() {
    document.getElementById('story-count').textContent = storyData.length;
    document.getElementById('gallery-count').textContent = photosData.length;
}

function loadStoryTable() {
    const tbody = document.getElementById('story-table-body');
    if (!tbody) return;

    if (storyData.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty-state"><i class="fas fa-heart-broken"></i><p>No story events yet</p></td></tr>';
        return;
    }

    const sortedData = [...storyData].sort((a, b) => new Date(b.date) - new Date(a.date));

    tbody.innerHTML = sortedData.map(event => `
        <tr>
            <td>${formatDate(event.date)}</td>
            <td>${event.title}</td>
            <td>${event.description.substring(0, 50)}${event.description.length > 50 ? '...' : ''}</td>
            <td>
                <button class="admin-btn btn-primary" onclick="editStory('${event.id}')" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="admin-btn btn-danger" onclick="deleteStory('${event.id}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function loadAdminGallery() {
    const grid = document.getElementById('admin-gallery-grid');
    if (!grid) return;

    if (photosData.length === 0) {
        grid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1;"><i class="fas fa-images"></i><p>No photos yet</p></div>';
        return;
    }

    grid.innerHTML = photosData.map((photo, index) => `
        <div class="gallery-item" style="position: relative;">
            <img src="${photo.image || photo.placeholder}" alt="${photo.title}" style="aspect-ratio: 1;">
            <div style="position: absolute; bottom: 0; left: 0; right: 0; background: rgba(0,0,0,0.7); color: white; padding: 0.5rem; display: flex; justify-content: space-between; align-items: center;">
                <span style="font-size: 0.9rem;">${photo.title}</span>
                <div>
                    <button class="admin-btn btn-primary" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" onclick="editPhoto('${photo.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="admin-btn btn-danger" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" onclick="deletePhoto('${photo.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function loadRecentActivity() {
    const activityDiv = document.getElementById('recent-activity');
    if (!activityDiv) return;

    // Combine story and photo events
    const activities = [];

    storyData.forEach(event => {
        activities.push({
            type: 'story',
            title: event.title,
            time: event.date,
            icon: 'fa-heart'
        });
    });

    photosData.forEach(photo => {
        activities.push({
            type: 'photo',
            title: photo.title,
            time: photo.date || new Date().toISOString(),
            icon: 'fa-image'
        });
    });

    activities.sort((a, b) => new Date(b.time) - new Date(a.time));

    if (activities.length === 0) {
        activityDiv.innerHTML = '<p>No recent activity</p>';
        return;
    }

    activityDiv.innerHTML = activities.slice(0, 5).map(activity => `
        <div style="display: flex; align-items: center; gap: 1rem; padding: 0.8rem 0; border-bottom: 1px solid #eee;">
            <i class="fas ${activity.icon}" style="color: var(--primary-pink); font-size: 1.2rem;"></i>
            <div style="flex: 1;">
                <div style="font-weight: 600;">${activity.title}</div>
                <div style="font-size: 0.85rem; color: var(--text-light);">${formatDate(activity.time)}</div>
            </div>
        </div>
    `).join('');
}

// Story CRUD
function showAddStoryModal() {
    document.getElementById('story-modal-title').textContent = 'Add Story Event';
    document.getElementById('story-form').reset();
    document.getElementById('story-id').value = '';
    document.getElementById('story-modal').classList.add('active');
}

function editStory(id) {
    const event = storyData.find(e => e.id === id);
    if (!event) return;

    document.getElementById('story-modal-title').textContent = 'Edit Story Event';
    document.getElementById('story-id').value = event.id;
    document.getElementById('story-title').value = event.title;
    document.getElementById('story-date').value = event.date;
    document.getElementById('story-description').value = event.description;
    document.getElementById('story-modal').classList.add('active');
}

function closeStoryModal() {
    document.getElementById('story-modal').classList.remove('active');
}

function saveStory(e) {
    e.preventDefault();

    const id = document.getElementById('story-id').value;
    const title = document.getElementById('story-title').value;
    const date = document.getElementById('story-date').value;
    const description = document.getElementById('story-description').value;

    if (id) {
        // Update existing
        const index = storyData.findIndex(e => e.id === id);
        storyData[index] = { ...storyData[index], title, date, description };
        showNotification('Story event updated!', 'success');
    } else {
        // Create new
        const newEvent = {
            id: Date.now().toString(),
            title,
            date,
            description,
            created: new Date().toISOString()
        };
        storyData.push(newEvent);
        showNotification('Story event added!', 'success');
    }

    saveStoryData();
    closeStoryModal();
    updateDashboard();
}

function deleteStory(id) {
    if (confirm('Are you sure you want to delete this story event?')) {
        storyData = storyData.filter(e => e.id !== id);
        saveStoryData();
        showNotification('Story event deleted!', 'success');
        updateDashboard();
    }
}

// Photo CRUD
function showAddPhotoModal() {
    document.getElementById('photo-modal-title').textContent = 'Add Photo';
    document.getElementById('photo-form').reset();
    document.getElementById('photo-id').value = '';
    document.getElementById('photo-modal').classList.add('active');
}

function editPhoto(id) {
    const photo = photosData.find(p => p.id === id);
    if (!photo) return;

    document.getElementById('photo-modal-title').textContent = 'Edit Photo';
    document.getElementById('photo-id').value = photo.id;
    document.getElementById('photo-title').value = photo.title;
    document.getElementById('photo-caption').value = photo.caption || '';
    document.getElementById('photo-url').value = photo.image || '';
    document.getElementById('photo-modal').classList.add('active');
}

function closePhotoModal() {
    document.getElementById('photo-modal').classList.remove('active');
}

function savePhoto(e) {
    e.preventDefault();

    const id = document.getElementById('photo-id').value;
    const title = document.getElementById('photo-title').value;
    const caption = document.getElementById('photo-caption').value;
    const image = document.getElementById('photo-url').value;

    if (id) {
        // Update existing
        const index = photosData.findIndex(p => p.id === id);
        photosData[index] = { ...photosData[index], title, caption, image };
        showNotification('Photo updated!', 'success');
    } else {
        // Create new
        const newPhoto = {
            id: Date.now().toString(),
            title,
            caption,
            image,
            date: new Date().toISOString()
        };
        photosData.push(newPhoto);
        showNotification('Photo added!', 'success');
    }

    savePhotosData();
    closePhotoModal();
    updateDashboard();
}

function deletePhoto(id) {
    if (confirm('Are you sure you want to delete this photo?')) {
        photosData = photosData.filter(p => p.id !== id);
        savePhotosData();
        showNotification('Photo deleted!', 'success');
        updateDashboard();
    }
}

// Export data (demo)
function exportData() {
    const data = {
        story: storyData,
        photos: photosData,
        exported: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'love-story-data-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showNotification('Data exported successfully!', 'success');
}

// Notification system
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    if (!notification) return;

    notification.textContent = message;
    notification.className = 'notification show ' + type;

    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// Navigation
function switchSection(sectionName) {
    document.querySelectorAll('.admin-section').forEach(section => {
        section.style.display = 'none';
    });

    const targetSection = document.getElementById(sectionName + '-section');
    if (targetSection) {
        targetSection.style.display = 'block';
    }

    document.querySelectorAll('.admin-menu a').forEach(link => {
        link.classList.remove('active');
    });

    document.querySelector(`.admin-menu a[data-section="${sectionName}"]`).classList.add('active');
}

// Event Listeners
function setupEventListeners() {
    // Login form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            login(username, password);
        });
    }

    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }

    // Story form
    const storyForm = document.getElementById('story-form');
    if (storyForm) {
        storyForm.addEventListener('submit', saveStory);
    }

    // Photo form
    const photoForm = document.getElementById('photo-form');
    if (photoForm) {
        photoForm.addEventListener('submit', savePhoto);
    }

    // Modal close buttons
    document.getElementById('close-story-modal') && document.getElementById('close-story-modal').addEventListener('click', closeStoryModal);
    document.getElementById('close-photo-modal') && document.getElementById('close-photo-modal').addEventListener('click', closePhotoModal);

    // Navigation menu
    document.querySelectorAll('.admin-menu a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = e.currentTarget.getAttribute('data-section');
            switchSection(section);
        });
    });

    // Close modals on outside click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });
}

// Default data
function getDefaultStoryData() {
    return [
        {
            id: '1',
            title: 'The First Meeting',
            date: '2024-01-15',
            description: 'Our eyes met across the crowded coffee shop. You smiled, and I knew my life would never be the same.',
            created: new Date().toISOString()
        },
        {
            id: '2',
            title: 'Our First Date',
            date: '2024-02-20',
            description: 'Under the stars at the rooftop restaurant, we talked for hours and discovered our perfect harmony.',
            created: new Date().toISOString()
        },
        {
            id: '3',
            title: 'I Love You',
            date: '2024-03-10',
            description: 'Three simple words that changed everything. I love you, Jacob. I love you, Emma.',
            created: new Date().toISOString()
        },
        {
            id: '4',
            title: 'First Christmas Together',
            date: '2024-12-25',
            description: 'Wrapped in each other\'s arms, watching the snowfall, knowing I had found my home.',
            created: new Date().toISOString()
        }
    ];
}

function getDefaultPhotosData() {
    return [
        {
            id: '1',
            title: 'Our First Date',
            caption: 'The night it all began',
            image: 'https://via.placeholder.com/400x400/fce4ec/b76e79?text=First+Date',
            date: new Date().toISOString()
        },
        {
            id: '2',
            title: 'Beach Day',
            caption: 'Sun, sand, and love',
            image: 'https://via.placeholder.com/400x400/f8bbd0/c2185b?text=Beach+Day',
            date: new Date().toISOString()
        },
        {
            id: '3',
            title: 'Anniversary',
            caption: 'One year of us',
            image: 'https://via.placeholder.com/400x400/fce4ec/b76e79?text=Anniversary',
            date: new Date().toISOString()
        },
        {
            id: '4',
            title: 'Adventure',
            caption: 'Exploring together',
            image: 'https://via.placeholder.com/400x400/f8bbd0/c2185b?text=Adventure',
            date: new Date().toISOString()
        }
    ];
}

// Utility function
function formatDate(dateString) {
    if (!dateString) return 'Unknown';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Initialize on page load
initApp();
