import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

type Account = {
  id: string
  label: string
  username: string
  region: string
  note: string
  lastUsed: string
}

type StretchPreset = {
  id: string
  name: string
  resolution: string
  aspect: string
  scaling: string
  note: string
}

type DisplayMode = {
  width: number
  height: number
  refreshRate: number
  label: string
}

type TabId = 'login' | 'stretch' | 'shop'
type GpuVendor = 'nvidia' | 'amd'

const STORAGE_KEY = 'valorant-utility-hub-v1'

const defaultPresets: StretchPreset[] = [
  {
    id: 'preset-1440',
    name: 'True Stretch 1440x1080',
    resolution: '1440 x 1080',
    aspect: '4:3',
    scaling: 'GPU scaling: Full-screen',
    note: 'Phu hop man 1080p, can dat scaling trong NVIDIA/AMD/Intel.',
  },
  {
    id: 'preset-1280',
    name: 'Classic 1280x960',
    resolution: '1280 x 960',
    aspect: '4:3',
    scaling: 'Display scaling: Full-screen',
    note: 'Preset pho bien cho crosshair va model rong hon.',
  },
  {
    id: 'preset-native',
    name: 'Restore native',
    resolution: '1920 x 1080',
    aspect: '16:9',
    scaling: 'No scaling / Aspect ratio',
    note: 'Dung de quay ve cau hinh mac dinh sau khi choi.',
  },
]

const regions = ['AP', 'NA', 'EU', 'KR', 'BR', 'LATAM']

const gpuGuides: Record<
  GpuVendor,
  { label: string; controlPanel: string; scaling: string; steps: string[] }
> = {
  nvidia: {
    label: 'NVIDIA',
    controlPanel: 'NVIDIA Control Panel',
    scaling: 'Adjust desktop size and position > Scaling: Full-screen',
    steps: [
      'Mo NVIDIA Control Panel',
      'Vao Change resolution va tao custom resolution neu can',
      'Vao Adjust desktop size and position',
      'Chon Perform scaling on: GPU va Scaling mode: Full-screen',
    ],
  },
  amd: {
    label: 'AMD',
    controlPanel: 'AMD Software: Adrenalin Edition',
    scaling: 'Gaming > Display > GPU Scaling + Scaling Mode: Full Panel',
    steps: [
      'Mo AMD Software: Adrenalin Edition',
      'Vao Gaming > Display',
      'Bat GPU Scaling',
      'Chon Scaling Mode: Full Panel va tao custom resolution neu can',
    ],
  },
}

const tabs: Array<{
  id: TabId
  label: string
  description: string
  marker: string
}> = [
  {
    id: 'login',
    label: 'Login Hub',
    description: 'Accounts + launcher',
    marker: 'L',
  },
  {
    id: 'stretch',
    label: 'True Stretch',
    description: 'Display presets',
    marker: 'S',
  },
  {
    id: 'shop',
    label: 'Shop',
    description: 'API status',
    marker: 'C',
  },
]

function loadAccounts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as { accounts?: Account[] }
    return Array.isArray(parsed.accounts) ? parsed.accounts : []
  } catch {
    return []
  }
}

function App() {
  const [accounts, setAccounts] = useState<Account[]>(loadAccounts)
  const [selectedAccountId, setSelectedAccountId] = useState('')
  const [activePresetId, setActivePresetId] = useState(defaultPresets[0].id)
  const [gpuVendor, setGpuVendor] = useState<GpuVendor>('nvidia')
  const [customResolution, setCustomResolution] = useState({
    width: '1440',
    height: '1080',
  })
  const [appliedDisplay, setAppliedDisplay] = useState('')
  const [isApplyingDisplay, setIsApplyingDisplay] = useState(false)
  const [displayModes, setDisplayModes] = useState<DisplayMode[]>([])
  const [isLoadingModes, setIsLoadingModes] = useState(false)
  const [activeTab, setActiveTab] = useState<TabId>('login')
  const [clipboardStatus, setClipboardStatus] = useState('')
  const [form, setForm] = useState({
    label: '',
    username: '',
    region: regions[0],
    note: '',
  })

  const selectedAccount = useMemo(
    () => accounts.find((account) => account.id === selectedAccountId),
    [accounts, selectedAccountId],
  )

  const activePreset = useMemo(
    () => defaultPresets.find((preset) => preset.id === activePresetId)!,
    [activePresetId],
  )

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ accounts }))
  }, [accounts])

  function addAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.label.trim() || !form.username.trim()) return

    const account: Account = {
      id: crypto.randomUUID(),
      label: form.label.trim(),
      username: form.username.trim(),
      region: form.region,
      note: form.note.trim(),
      lastUsed: '',
    }

    setAccounts((current) => [account, ...current])
    setSelectedAccountId(account.id)
    setForm({ label: '', username: '', region: regions[0], note: '' })
  }

  function removeAccount(id: string) {
    setAccounts((current) => current.filter((account) => account.id !== id))
    if (selectedAccountId === id) setSelectedAccountId('')
  }

  function markUsed(id: string) {
    const now = new Date().toLocaleString('vi-VN')
    setAccounts((current) =>
      current.map((account) =>
        account.id === id ? { ...account, lastUsed: now } : account,
      ),
    )
  }

  function exportData() {
    const payload = JSON.stringify({ accounts, presets: defaultPresets }, null, 2)
    navigator.clipboard.writeText(payload)
    setClipboardStatus('Da copy backup JSON')
  }

  function openRiotClient() {
    if (selectedAccount) markUsed(selectedAccount.id)
    window.open('riotclient://', '_self')
  }

  function copyUsername(account = selectedAccount) {
    if (!account) return
    navigator.clipboard.writeText(account.username)
    setClipboardStatus(`Da copy username: ${account.username}`)
  }

  function prepareLogin(account = selectedAccount) {
    if (!account) return
    setSelectedAccountId(account.id)
    markUsed(account.id)
    navigator.clipboard.writeText(account.username)
    setClipboardStatus(`San sang dang nhap: ${account.label}`)
    window.open('riotclient://', '_self')
  }

  async function applyDisplayPreset() {
    const width = Number(customResolution.width)
    const height = Number(customResolution.height)
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 640 || height < 480) {
      setAppliedDisplay('Do phan giai khong hop le')
      return
    }

    setIsApplyingDisplay(true)
    try {
      if (!window.valorantHub?.applyResolution) {
        setAppliedDisplay(
          `Dang chay o browser: da luu preset ${width} x ${height}, nhung chua doi Windows.`,
        )
        return
      }

      const result = await window.valorantHub.applyResolution(width, height)
      const prefix = result.ok ? 'Da ap dung' : 'Khong ap dung duoc'
      setAppliedDisplay(
        `${prefix}: ${gpuGuides[gpuVendor].label} | ${width} x ${height} | ${result.message}`,
      )
    } catch (error) {
      setAppliedDisplay(
        error instanceof Error
          ? `Khong ap dung duoc: ${error.message}`
          : 'Khong ap dung duoc resolution.',
      )
    } finally {
      setIsApplyingDisplay(false)
    }
  }

  async function loadDisplayModes() {
    setIsLoadingModes(true)
    try {
      if (!window.valorantHub?.getDisplayModes) {
        setAppliedDisplay('Hay chay bang npm run desktop de doc display modes.')
        return
      }

      const result = await window.valorantHub.getDisplayModes()
      setDisplayModes(result.modes)
      setAppliedDisplay(result.message)
    } catch (error) {
      setAppliedDisplay(
        error instanceof Error
          ? `Khong doc duoc display modes: ${error.message}`
          : 'Khong doc duoc display modes.',
      )
    } finally {
      setIsLoadingModes(false)
    }
  }

  return (
    <main className="desktop-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark">V</div>
          <div>
            <p className="eyebrow">Utility Hub</p>
            <h1>Valorant</h1>
          </div>
        </div>

        <nav className="tab-list" aria-label="Main sections">
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.id}
              className={activeTab === tab.id ? 'tab-button active' : 'tab-button'}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="tab-marker">{tab.marker}</span>
              <span>
                <strong>{tab.label}</strong>
                <small>{tab.description}</small>
              </span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="pulse-dot" />
          <div>
            <strong>Safe MVP</strong>
            <small>Local data only</small>
          </div>
        </div>
      </aside>

      <section className="content-shell">
        <header className="topbar">
          <div>
            <p className="eyebrow">Desktop control center</p>
            <h2>{tabs.find((tab) => tab.id === activeTab)?.label}</h2>
          </div>
          <div className="topbar-metrics">
            {clipboardStatus && <span>{clipboardStatus}</span>}
            <span>{accounts.length} accounts</span>
            <span>{activePreset.resolution}</span>
          </div>
        </header>

        {activeTab === 'login' && (
          <section className="tab-panel login-layout">
            <div className="hero-card login-hero">
              <div>
                <p className="eyebrow">Login hub</p>
                <h3>Chon account, mo Riot Client, vao game nhanh hon</h3>
                <p>
                  Nut Dang nhap se copy username, danh dau account vua dung va mo
                  Riot Client. Password va 2FA van nhap trong client chinh thuc.
                </p>
              </div>
              <div className="login-actions">
                <button
                  type="button"
                  className="primary-action large"
                  disabled={!selectedAccount}
                  onClick={() => prepareLogin()}
                >
                  Dang nhap
                </button>
                <button
                  type="button"
                  className="ghost-action"
                  disabled={!selectedAccount}
                  onClick={() => copyUsername()}
                >
                  Copy username
                </button>
                <button type="button" className="ghost-action" onClick={openRiotClient}>
                  Mo Riot Client
                </button>
              </div>
            </div>

            <div className="panel selected-card command-card">
              <p className="eyebrow">Dang chon</p>
              <strong>{selectedAccount?.label ?? 'Chua chon account'}</strong>
              <span>
                {selectedAccount
                  ? `${selectedAccount.username} | ${selectedAccount.region}`
                  : 'Chon mot account ben duoi de kich hoat nut Dang nhap.'}
              </span>
              <small>
                {selectedAccount?.note ||
                  'App khong luu password va khong tu dong dieu khien man hinh login.'}
              </small>
              <div className="login-steps">
                <span>1. Chon profile account</span>
                <span>2. Bam Dang nhap de copy username va mo Riot Client</span>
                <span>3. Paste username, nhap password/2FA trong Riot Client</span>
              </div>
            </div>

            <div className="panel glass-panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Account vault</p>
                  <h3>Them account</h3>
                </div>
                <button type="button" className="secondary" onClick={exportData}>
                  Copy backup
                </button>
              </div>

              <form className="account-form" onSubmit={addAccount}>
                <label>
                  Ten goi nho
                  <input
                    value={form.label}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        label: event.target.value,
                      }))
                    }
                    placeholder="Main, Alt AP..."
                  />
                </label>
                <label>
                  Username
                  <input
                    value={form.username}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        username: event.target.value,
                      }))
                    }
                    placeholder="Khong luu password"
                  />
                </label>
                <label>
                  Region
                  <select
                    value={form.region}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        region: event.target.value,
                      }))
                    }
                  >
                    {regions.map((region) => (
                      <option key={region}>{region}</option>
                    ))}
                  </select>
                </label>
                <label className="wide">
                  Ghi chu
                  <input
                    value={form.note}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        note: event.target.value,
                      }))
                    }
                    placeholder="Rank, skin can theo doi, email goi nho..."
                  />
                </label>
                <button type="submit">Luu account</button>
              </form>
            </div>

            <div className="panel account-directory">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Profiles</p>
                  <h3>Danh sach account</h3>
                </div>
                <span className="status-pill">{accounts.length}</span>
              </div>

              <div className="account-list">
                {accounts.length === 0 ? (
                  <p className="empty">
                    Chua co account nao. Them account dau tien de bat dau.
                  </p>
                ) : (
                  accounts.map((account) => (
                    <article
                      className={
                        account.id === selectedAccountId
                          ? 'account-row selected'
                          : 'account-row'
                      }
                      key={account.id}
                    >
                      <button
                        type="button"
                        className="account-main"
                        onClick={() => setSelectedAccountId(account.id)}
                      >
                        <strong>{account.label}</strong>
                        <span>{account.username}</span>
                        <small>
                          {account.region}
                          {account.lastUsed
                            ? ` | Last used: ${account.lastUsed}`
                            : ''}
                        </small>
                      </button>
                      <button
                        type="button"
                        className="login-mini-button"
                        aria-label={`Dang nhap ${account.label}`}
                        onClick={() => prepareLogin(account)}
                      >
                        Login
                      </button>
                      <button
                        type="button"
                        className="icon-button copy-button"
                        aria-label={`Copy username ${account.label}`}
                        onClick={() => copyUsername(account)}
                      >
                        c
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Xoa ${account.label}`}
                        onClick={() => removeAccount(account.id)}
                      >
                        x
                      </button>
                    </article>
                  ))
                )}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'stretch' && (
          <section className="tab-panel stretch-layout">
            <div className="panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Display presets</p>
                  <h3>True stretch setup</h3>
                </div>
                <span className="status-pill neutral">
                  {gpuGuides[gpuVendor].label}
                </span>
              </div>

              <div className="gpu-toggle" aria-label="GPU vendor">
                {(['nvidia', 'amd'] as GpuVendor[]).map((vendor) => (
                  <button
                    type="button"
                    key={vendor}
                    className={gpuVendor === vendor ? 'gpu-option active' : 'gpu-option'}
                    onClick={() => setGpuVendor(vendor)}
                  >
                    <strong>{gpuGuides[vendor].label}</strong>
                    <span>{gpuGuides[vendor].controlPanel}</span>
                  </button>
                ))}
              </div>

              <div className="resolution-builder">
                <label>
                  Width
                  <input
                    inputMode="numeric"
                    value={customResolution.width}
                    onChange={(event) =>
                      setCustomResolution((current) => ({
                        ...current,
                        width: event.target.value,
                      }))
                    }
                    placeholder="1440"
                  />
                </label>
                <label>
                  Height
                  <input
                    inputMode="numeric"
                    value={customResolution.height}
                    onChange={(event) =>
                      setCustomResolution((current) => ({
                        ...current,
                        height: event.target.value,
                      }))
                    }
                    placeholder="1080"
                  />
                </label>
                <button
                  type="button"
                  className="primary-action"
                  disabled={isApplyingDisplay}
                  onClick={applyDisplayPreset}
                >
                  {isApplyingDisplay ? 'Dang ap dung...' : 'Ap dung'}
                </button>
              </div>

              <div className="mode-tools">
                <button
                  type="button"
                  className="secondary"
                  disabled={isLoadingModes}
                  onClick={loadDisplayModes}
                >
                  {isLoadingModes ? 'Dang doc modes...' : 'Doc resolution ho tro'}
                </button>
                {displayModes.length > 0 && (
                  <select
                    value=""
                    aria-label="Chon resolution duoc Windows ho tro"
                    onChange={(event) => {
                      const [width, height] = event.target.value.split('x')
                      if (width && height) setCustomResolution({ width, height })
                    }}
                  >
                    <option value="">Chon resolution kha dung...</option>
                    {displayModes.map((mode) => (
                      <option
                        key={`${mode.width}x${mode.height}-${mode.refreshRate}`}
                        value={`${mode.width}x${mode.height}`}
                      >
                        {mode.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="preset-list compact-presets">
                {defaultPresets.map((preset) => (
                  <button
                    type="button"
                    key={preset.id}
                    className={preset.id === activePresetId ? 'preset active' : 'preset'}
                    onClick={() => {
                      setActivePresetId(preset.id)
                      const [width, height] = preset.resolution
                        .split(' x ')
                        .map((value) => value.trim())
                      setCustomResolution({ width, height })
                    }}
                  >
                    <strong>{preset.name}</strong>
                    <span>{preset.resolution}</span>
                    <small>Quick fill</small>
                  </button>
                ))}
              </div>

              {appliedDisplay && (
                <div className="applied-banner">
                  <strong>Preset dang ap dung</strong>
                  <span>{appliedDisplay}</span>
                </div>
              )}
            </div>

            <div className="panel checklist">
              <p className="eyebrow">Apply sequence</p>
              <h3>{gpuGuides[gpuVendor].controlPanel}</h3>
              <p>
                Muc tieu hien tai: {customResolution.width || '...'} x{' '}
                {customResolution.height || '...'} tren {gpuGuides[gpuVendor].label}.
              </p>
              <label>
                <input type="checkbox" /> Backup config truoc khi sua
              </label>
              {gpuGuides[gpuVendor].steps.map((step) => (
                <label key={step}>
                  <input type="checkbox" /> {step}
                </label>
              ))}
              <label>
                <input type="checkbox" /> Test trong range, sau do restore neu can
              </label>
            </div>
          </section>
        )}

        {activeTab === 'shop' && (
          <section className="tab-panel shop-layout">
            <div className="panel warning-panel">
              <p className="eyebrow">Shop checker</p>
              <h3>Trang thai API</h3>
              <div className="warning-box">
                <strong>
                  Khong trien khai check shop bang endpoint khong chinh thuc.
                </strong>
                <p>
                  Riot hien khong cung cap API cong khai cho daily shop Valorant.
                  Ban MVP nay giu module shop o dang theo doi trang thai de tranh
                  yeu cau password Riot hoac goi API noi bo.
                </p>
              </div>
            </div>

            <div className="panel">
              <p className="eyebrow">Rules</p>
              <h3>Pham vi an toan</h3>
              <div className="roadmap">
                <span>San sang khi co API chinh thuc</span>
                <span>Khong luu password</span>
                <span>Khong hook game/Vanguard</span>
                <span>Khong goi endpoint noi bo</span>
              </div>
            </div>
          </section>
        )}
      </section>
    </main>
  )
}

export default App
