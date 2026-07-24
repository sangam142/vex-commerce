import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center pt-32">
      <p className="text-6xl font-light">404</p>
      <p className="mt-2 text-gray-400">That page drifted out of stock.</p>
      <Link to="/" className="btn-primary mt-6">Back home</Link>
    </div>
  );
}
