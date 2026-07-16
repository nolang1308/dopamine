import React, {useState, useEffect, useRef} from 'react'
import './EmployeePanel.scss'
import employeeIcon from '../ImageAssets/employee_icon.png'
import {useDraggable} from './useDraggable'
import Tooltip from '../components/Tooltip/Tooltip'
import { useTime } from '../useTime'

export interface Employee {
    id: number
    level: number
}

export interface UpgradeTier {
    incomePerMin: number
    upgradeCostToNext: number | null
}

export const UPGRADE_TIERS: UpgradeTier[] = [
    {incomePerMin: 200, upgradeCostToNext: 100_000},
    {incomePerMin: 500, upgradeCostToNext: 150_000},
    {incomePerMin: 1000, upgradeCostToNext: 200_000},
    {incomePerMin: 2000, upgradeCostToNext: 250_000},
    {incomePerMin: 2500, upgradeCostToNext: 300_000},
    {incomePerMin: 3000, upgradeCostToNext: null},
]

export const EMPLOYEE_HIRE_COST = 0
export const EMPLOYEE_SALARY = 2000000

export function calcTotalPayoutPerMin(employees: Employee[]): number {
    return employees.reduce((sum, e) => sum + UPGRADE_TIERS[e.level].incomePerMin, 0)
}

interface FloatText {
    id: number
    empId: number
    amount: number
}

interface EmployeePanelProps {
    employees: Employee[]
    assets: number
    payoutTick?: number
    onRequestHire: () => void
    onRequestUpgrade: (emp: Employee) => void
}

function EmployeePanel({employees, assets, payoutTick, onRequestHire, onRequestUpgrade}: EmployeePanelProps) {
    const {pos, isDragging, startDrag, elRef} = useDraggable({x: 330, y: 20})
    const t = useTime()
    const isWorking = t.hour >= 9 && t.hour < 18

    const [floatTexts, setFloatTexts] = useState<FloatText[]>([])
    const floatIdRef = useRef(0)

    useEffect(() => {
        if (!payoutTick) return
        const texts: FloatText[] = employees.map(emp => ({
            id: ++floatIdRef.current,
            empId: emp.id,
            amount: UPGRADE_TIERS[emp.level].incomePerMin,
        }))
        setFloatTexts(prev => [...prev, ...texts])
        const ids = texts.map(t => t.id)
        setTimeout(() => setFloatTexts(prev => prev.filter(t => !ids.includes(t.id))), 1600)
    }, [payoutTick])

    const [panelHovered, setPanelHovered] = useState(false)

    const panelWidth = elRef.current?.offsetWidth ?? 260
    const tipDir = (pos.x + panelWidth / 2) < window.innerWidth / 2 ? 'right' : 'left'
    const tipStyle: React.CSSProperties = tipDir === 'right'
        ? {position: 'absolute', top: '50%', left: 'calc(100% + 12px)', transform: 'translateY(-50%)', zIndex: 200, pointerEvents: 'none', whiteSpace: 'nowrap'}
        : {position: 'absolute', top: '50%', right: 'calc(100% + 12px)', transform: 'translateY(-50%)', zIndex: 200, pointerEvents: 'none', whiteSpace: 'nowrap'}

    return (
        <>
            <div
                ref={elRef as React.RefObject<HTMLDivElement>}
                className={`emp-panel${isDragging ? ' emp-panel--dragging' : ''}`}
                style={{left: pos.x, top: pos.y, right: 'auto'}}
                onPointerDown={e => {
                    const target = e.target as HTMLElement
                    if (target.closest('button') || target.closest('.emp-panel__slot')) return
                    e.stopPropagation()
                    startDrag(e.clientX, e.clientY)
                }}
                onPointerEnter={() => setPanelHovered(true)}
                onPointerLeave={() => setPanelHovered(false)}
            >
                <div className="emp-panel__icons-row">
                    <div className="emp-panel__add-wrap">
                        <button className="emp-panel__add-btn" onClick={onRequestHire}>+</button>
                    </div>

                    {employees.length === 0 ? (
                        <span className="emp-panel__empty">직원 없음</span>
                    ) : (
                        employees.map(emp => {
                            const tier = UPGRADE_TIERS[emp.level]
                            const isMax = tier.upgradeCostToNext === null
                            return (
                                <div
                                    key={emp.id}
                                    className={`emp-panel__slot${isMax ? '' : ' emp-panel__slot--upgradable'}${!isWorking ? ' emp-panel__slot--offwork' : ''}`}
                                    onClick={() => { if (!isMax && isWorking) onRequestUpgrade(emp) }}
                                >
                                    <div className="emp-panel__avatar">
                                        <img src={employeeIcon} alt="직원" className="emp-panel__avatar-img" draggable={false}/>
                                    </div>
                                    <span className="emp-panel__slot-income">
                                        ₩{tier.incomePerMin.toLocaleString()}/m
                                    </span>
                                    {emp.level > 0 && (
                                        <span className="emp-panel__slot-stars">
                                            {'★'.repeat(emp.level)}
                                        </span>
                                    )}
                                    {isWorking && floatTexts.filter(ft => ft.empId === emp.id).map(ft => (
                                        <span key={ft.id} className="emp-panel__float-text">
                                            +₩{ft.amount.toLocaleString()}
                                        </span>
                                    ))}
                                    {!isWorking && (
                                        <div className="emp-panel__offwork-overlay">퇴근</div>
                                    )}
                                </div>
                            )
                        })
                    )}
                </div>

                {employees.length > 0 && (() => {
                    const totalPerMin = employees.reduce((sum, e) => sum + UPGRADE_TIERS[e.level].incomePerMin, 0)
                    const totalSalary = EMPLOYEE_SALARY * employees.length
                    return (
                        <div className="emp-panel__stats">
                            <span className="emp-panel__stats-item">
                                <span className="emp-panel__stats-label">월급 합계 : </span>
                                <span className="emp-panel__stats-value emp-panel__stats-value--cost">₩{totalSalary.toLocaleString()}원</span>
                            </span>
                            <span className="emp-panel__stats-sep" />
                            <span className="emp-panel__stats-item">
                                <span className="emp-panel__stats-label">분당 수익 : </span>
                                <span className="emp-panel__stats-value emp-panel__stats-value--income">₩{totalPerMin.toLocaleString()}/m</span>
                            </span>
                        </div>
                    )
                })()}

                {panelHovered && (
                    <div style={tipStyle}>
                        <Tooltip
                            text={`직원들을 고용하여 돈을 법니다. \n10분마다 수입이 생기며, 성과금을 지금하여 업그레이드 할 수 있습니다.\n직원은 1명당 월급 200만원을 요구합니다.`}
                            visible={panelHovered}
                            direction={tipDir}
                        />
                    </div>
                )}
            </div>
        </>
    )
}

export default EmployeePanel
