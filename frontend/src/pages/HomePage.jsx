/** Public landing page (equivalent to the index.html template). */
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/** Short description of each module shown in the cards. */
const FEATURES = [
  { title: 'Products', text: 'Register, edit and manage products.' },
  { title: 'Orders', text: 'Process customer orders efficiently.' },
  { title: 'Users', text: 'Manage administrators and customers.' },
];

export default function HomePage() {
  const { user } = useAuth();

  return (
    <>
      <nav className="navbar navbar-dark home-navbar">
        <div className="container">
          <Link className="navbar-brand fw-bold" to="/">Virtual Store</Link>
          {user ? (
            <Link className="btn btn-light text-primary" to="/dashboard">Go to dashboard</Link>
          ) : (
            <Link className="btn btn-light text-primary" to="/login">Login</Link>
          )}
        </div>
      </nav>

      <section className="hero">
        <div className="container">
          <h1 className="display-4 fw-bold">Virtual Store</h1>
          <p className="lead mt-4">
            Modern web application for inventory, products, users and order management.
          </p>
          <Link to={user ? '/dashboard' : '/login'} className="btn btn-primary btn-lg mt-3">
            Get Started
          </Link>
        </div>
      </section>

      <section className="py-5">
        <div className="container">
          <div className="row g-4">
            {FEATURES.map((feature) => (
              <div className="col-md-4" key={feature.title}>
                <div className="card feature-card h-100">
                  <div className="card-body text-center">
                    <h3>{feature.title}</h3>
                    <p>{feature.text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
