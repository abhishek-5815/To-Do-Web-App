# TaskFlow — Smart To-Do Web App

A beautiful, responsive task management application built with vanilla HTML, CSS, and JavaScript. Manage your daily activities efficiently with a premium dark-mode interface featuring glassmorphism design.

## ✨ Features

### Core Features
- **Add Tasks** — Create tasks with title, description, due date, and due time
- **Edit Tasks** — Update any task detail inline with a visual edit mode
- **Delete Tasks** — Remove tasks with a confirmation modal
- **Mark Complete** — Toggle task status with animated checkbox
- **Local Storage** — Data persists across browser sessions with no page reload

### Organization & Filtering
- **Filter Tabs** — View All / Pending / Completed with live count badges
- **Sort Options** — Sort by Date Added, Due Date, Due Time, or Alphabetically
- **Search Tasks** — Instant search with highlighted matches (Ctrl+K shortcut)
- **Section Dividers** — Pending and Completed tasks organized into visual groups
- **Clear Completed** — Bulk remove all completed tasks with one click

### Visual & UX
- **Progress Bar** — Visual completion progress with shimmer animation
- **Overdue Detection** — Red visual indicator for tasks past their due date
- **Due Soon Warning** — Amber indicator for tasks due within 24 hours
- **Dynamic Subtitle** — Header shows remaining/overdue task counts
- **Toast Notifications** — Feedback for every action
- **Responsive Design** — Works seamlessly on desktop, tablet, and mobile
- **No Dependencies** — Pure HTML, CSS, and JavaScript

## 🚀 Getting Started

1. Clone or download this repository
2. Open `index.html` in any modern web browser
3. Start adding tasks!

No build tools, framework, or server required.

## 📁 Project Structure

```
task 4/
├── index.html    # Main HTML structure
├── index.css     # Design system & styles
├── app.js        # Application logic
└── README.md     # Documentation
```

## 🎨 Design

- Premium dark mode with glassmorphism effects
- Ambient animated background blobs
- Micro-animations and smooth transitions
- Inter font from Google Fonts
- Fully responsive layout (mobile-first)
- Progress bar with shimmer effect
- Heartbeat footer animation

## 🛠 Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Structure & semantics |
| CSS3 | Styling, animations, responsive |
| JavaScript (ES6) | Logic, DOM manipulation |
| Local Storage | Data persistence |

## 📋 Keyboard Shortcuts

| Key | Action |
|---|---|
| `Ctrl + K` | Focus search bar |
| `Escape` | Cancel edit / Close modal / Clear search |

## 📦 Deployment

Deploy to any static hosting service:

- **GitHub Pages** — Push to a GitHub repo, enable Pages in settings
- **Netlify** — Drag and drop the folder to [netlify.com](https://netlify.com)
- **Vercel** — Import repo at [vercel.com](https://vercel.com)

## ✅ Validation Rules

- Task title cannot be empty
- Date cannot be set in the past (date picker enforced)
- Duplicate pending tasks with same title are prevented

## License

MIT
