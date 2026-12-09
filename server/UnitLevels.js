function unitLevel(account, dataId) {
  return (
    account.unitLevels?.[dataId] ?? account.army?.find((unit) => unit.dataId === dataId)?.level ?? 0
  )
}

function upgradeLevels(account) {
  const levels = new Map((account.army || []).map((unit) => [unit.dataId, unit.level]))
  for (const [dataId, level] of Object.entries(account.unitLevels || {}))
    levels.set(Number(dataId), level)
  return [...levels].map(([dataId, level]) => ({ dataId, level }))
}

module.exports = { unitLevel, upgradeLevels }
