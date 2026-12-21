import { api } from './api'

export const fetchCaProfile = () => api.get('/campus-ambassador/profile')
export const applyForCa = (payload) => api.post('/campus-ambassador/apply', payload)
export const fetchCaDashboard = () => api.get('/campus-ambassador/dashboard')
export const fetchCaRewards = () => api.get('/campus-ambassador/rewards')
export const fetchCaSubmissions = () => api.get('/campus-ambassador/submissions')
export const fetchCaLeaderboard = (type = 'global') => api.get('/campus-ambassador/leaderboard', { query: { type }, auth: false })
export const submitSocialProof = (payload) => api.post('/campus-ambassador/submit/social', payload)
export const submitOfflineProof = (payload) => api.post('/campus-ambassador/submit/offline', payload)
export const submitSponsorLead = (payload) => api.post('/campus-ambassador/submit/sponsor', payload)

export const PLATFORMS = [
    { value: 'INSTAGRAM_REEL', label: 'Instagram Reel' },
    { value: 'INSTAGRAM_STORY', label: 'Instagram Story' },
    { value: 'LINKEDIN_POST', label: 'LinkedIn Post' },
    { value: 'YOUTUBE_PROMOTION', label: 'YouTube' },
    { value: 'FACEBOOK_PROMOTION', label: 'Facebook' },
    { value: 'WHATSAPP_PROMOTION', label: 'WhatsApp' },
]

export const OFFLINE_TYPES = [
    { value: 'POSTERS', label: 'Posters' },
    { value: 'STANDEES', label: 'Standees' },
    { value: 'NOTICE_BOARD_PROMOTIONS', label: 'Notice board' },
    { value: 'CLASSROOM_ANNOUNCEMENTS', label: 'Classroom announcement' },
    { value: 'WORKSHOP_PROMOTIONS', label: 'Workshop promotion' },
]

export const labelFor = (list, value) => list.find((item) => item.value === value)?.label || value

export const SPONSOR_STATUS_LABELS = {
    SUBMITTED: 'Submitted',
    REVIEWED: 'Reviewed',
    MEETING_SCHEDULED: 'Meeting scheduled',
    CONVERTED: 'Converted',
    REJECTED: 'Rejected',
}

export const STATUS_TONES = {
    PENDING: 'warning',
    SUBMITTED: 'warning',
    APPROVED: 'success',
    CONVERTED: 'success',
    REVIEWED: 'info',
    MEETING_SCHEDULED: 'info',
    REJECTED: 'danger',
}

export const HOW_TO_EARN = [
    { title: 'Referral sign-up', points: '10 pts', detail: 'Someone registers on Anwesha with your referral code.' },
    { title: 'Event registration', points: '20+ pts', detail: 'A person you referred registers for an event.' },
    { title: 'Paid registration', points: '100 pts', detail: 'A person you referred pays for a special event.' },
    { title: 'Social media post', points: '5+ pts', detail: 'Scored on reach: likes, comments, shares, saves and views.' },
    { title: 'Offline publicity', points: '50 pts', detail: 'Posters, standees, notice boards, classroom announcements.' },
    { title: 'Sponsor lead', points: 'up to 600 pts', detail: '20 on submission, more as the lead moves to a meeting and a deal.' },
    { title: 'College milestones', points: '100–1000 pts', detail: 'Bonus at 10, 25, 50 and 100 referrals from one college.' },
]

export const formatDate = (iso) => {
    if (!iso) return ''
    const d = new Date(iso)
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}
