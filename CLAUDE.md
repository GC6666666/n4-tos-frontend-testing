# N4 TOS Frontend Project

This is a React frontend project using Vite, TypeScript, and Ant Design.

## Project Structure
- Frontend framework: React 19
- Build tool: Vite 7
- UI Library: Ant Design 5
- State management: React hooks
- Routing: React Router DOM 7
- Charts: Recharts 3
- HTTP client: Axios
- Utilities: Lodash, Day.js

## Development Commands
- `npm run dev` - Start development server
- `npm run build` - Build for production  
- `npm run lint` - Run ESLint
- `npm run preview` - Preview production build

## Project Management System
This project now includes Claude Code PM (CCPM) for structured development workflow:

### Core PM Commands
- `/pm:prd-new feature-name` - Create new Product Requirements Document
- `/pm:prd-parse feature-name` - Convert PRD to implementation epic
- `/pm:epic-oneshot feature-name` - Break down and sync to GitHub
- `/pm:issue-start 1234` - Start work on specific issue
- `/pm:next` - Get next priority task

### Development Rules
- NO PARTIAL IMPLEMENTATION
- NO CODE DUPLICATION - reuse existing functions
- IMPLEMENT TESTS FOR EVERY FUNCTION
- NO INCONSISTENT NAMING - follow existing patterns
- NO OVER-ENGINEERING - keep it simple

## Repository Information
- Repository: n4-frontend
- GitHub integration via Claude Code PM system
- Local development with hot reload at http://localhost:5173

---

> Think carefully and implement the most concise solution that changes as little code as possible.