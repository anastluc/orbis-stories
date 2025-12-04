import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Login } from '@/pages/Login';
import { Signup } from '@/pages/Signup';
import { Projects } from '@/pages/Projects';
import { ProjectAdmin } from '@/pages/ProjectAdmin';
import { ResourcePool } from '@/pages/ResourcePool';
import { StoryEditor } from '@/pages/StoryEditor';
import { StoryPlayer } from '@/pages/StoryPlayer';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Projects />
              </ProtectedRoute>
            }
          />
          <Route
            path="/project/:projectId/admin"
            element={
              <ProtectedRoute>
                <ProjectAdmin />
              </ProtectedRoute>
            }
          />
          <Route
            path="/project/:projectId/pool"
            element={
              <ProtectedRoute>
                <ResourcePool />
              </ProtectedRoute>
            }
          />
          <Route
            path="/project/:projectId/editor/:storyId?"
            element={
              <ProtectedRoute>
                <StoryEditor />
              </ProtectedRoute>
            }
          />
          <Route
            path="/project/:projectId/player/:storyId"
            element={
              <ProtectedRoute>
                <StoryPlayer />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
