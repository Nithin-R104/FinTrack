import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { apiRequest } from '../api'

function Upload() {
  const [accounts, setAccounts] = useState([])
  const [selectedAccount, setSelectedAccount] = useState('Primary account')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    apiRequest('/accounts')
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setAccounts(list)
          setSelectedAccount(list[0].account_name)
        }
      })
      .catch(() => {})
  }, [])

  function handleFilePick(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setNotice(
      `Selected "${file.name}". Automated bank statement parsing is not enabled on the backend yet—use Transactions to log entries directly.`
    )
    e.target.value = ''
  }

  return (
    <div>
      <header className="ft-page-head">
        <div>
          <h1>Upload</h1>
          <p>Import a bank statement into your transaction ledger.</p>
        </div>
      </header>

      {notice && <div className="ft-notice">{notice}</div>}

      <section className="ft-split">
        <div className="ft-split-left">
          <h2 style={{ margin: '0 0 6px', fontSize: '18px', fontWeight: 600 }}>
            Upload a bank statement
          </h2>
          <p style={{ margin: '0 0 14px', fontSize: '13px', color: 'var(--ft-muted)' }}>
            Choose the account that should receive the imported transactions.
          </p>

          <select
            className="ft-select"
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
            aria-label="Target account"
          >
            {accounts.length > 0 ? (
              accounts.map((acc) => (
                <option key={acc.id} value={acc.account_name}>
                  {acc.account_name}
                </option>
              ))
            ) : (
              <option value="Primary account">Primary account</option>
            )}
          </select>

          <div className="ft-dropzone">
            <div style={{ fontSize: '18px', color: 'var(--ft-green)', marginBottom: '8px' }}>↑</div>
            <div style={{ fontWeight: 600, fontSize: '13.5px', marginBottom: '12px' }}>
              Drag a statement here or choose a file
            </div>
            <label className="ft-btn" style={{ cursor: 'pointer' }}>
              Choose file
              <input
                type="file"
                accept=".csv,.pdf"
                style={{ display: 'none' }}
                onChange={handleFilePick}
              />
            </label>
          </div>
        </div>

        <div className="ft-split-right">
          <h2 style={{ margin: '0 0 10px', fontSize: '18px', fontWeight: 600 }}>
            How imports work
          </h2>

          <div className="ft-step-item">
            <span className="ft-step-num">01</span>
            <div>
              <div style={{ fontWeight: 600, fontSize: '13px' }}>Choose an account</div>
              <div style={{ fontSize: '12px', color: 'var(--ft-muted)', marginTop: '2px' }}>
                Select where the transactions belong.
              </div>
            </div>
          </div>

          <div className="ft-step-item">
            <span className="ft-step-num">02</span>
            <div>
              <div style={{ fontWeight: 600, fontSize: '13px' }}>Upload your statement</div>
              <div style={{ fontSize: '12px', color: 'var(--ft-muted)', marginTop: '2px' }}>
                FinTrack reads the statement and extracts entries.
              </div>
            </div>
          </div>

          <div className="ft-step-item" style={{ borderBottom: 'none' }}>
            <span className="ft-step-num">03</span>
            <div>
              <div style={{ fontWeight: 600, fontSize: '13px' }}>Check import status</div>
              <div style={{ fontSize: '12px', color: 'var(--ft-muted)', marginTop: '2px' }}>
                Review imported entries in your ledger or{' '}
                <Link to="/transactions" className="ft-link-action">
                  add a transaction manually
                </Link>
                .
              </div>
            </div>
          </div>
        </div>
      </section>

      <hr className="ft-rule-strong" />

      <section>
        <div className="ft-section-head">
          <h2>Import history</h2>
        </div>

        <div className="ft-table-wrap">
          <table className="ft-table">
            <thead>
              <tr>
                <th>Statement</th>
                <th>Account</th>
                <th>Uploaded</th>
                <th>Entries</th>
                <th className="right">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={5} className="ft-td-muted">
                  No bank statements imported yet.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default Upload
