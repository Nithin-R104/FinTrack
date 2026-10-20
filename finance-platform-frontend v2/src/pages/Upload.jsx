import '../App.css'
import { Link } from 'react-router-dom'

function Upload() {
  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Imports</h1>
          <p>Statement and receipt processing is not configured yet.</p>
        </div>
      </div>

      <div className="upload-card">
        <h2>No files have been processed</h2>
        <p>
          This project does not currently parse statements or receipts. No
          uploaded file will be marked as processed or added to your financial
          data.
        </p>
        <Link to="/transactions" className="primary-btn">
          Add a transaction
        </Link>
      </div>
    </div>
  )
}

export default Upload
