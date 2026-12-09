//CoC1.70 ARMv7 decode VM0x76624; server base VM0x771d0
class LogicAllianceSettingsChangedCommand {
  static type = 6

  static decode(stream) {
    const allianceHighId = stream.readInt() //allianceHighId
    const allianceLowId = stream.readInt() //allianceLowId
    const badgeDataId = stream.readInt() //badgeDataId
    const commandId = stream.readInt() //commandId
    const subTick = stream.readInt() //subTick
    return { type: 6, allianceHighId, allianceLowId, badgeDataId, commandId, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.allianceHighId) //allianceHighId
    stream.writeInt(command.allianceLowId) //allianceLowId
    stream.writeInt(command.badgeDataId) //badgeDataId
    stream.writeInt(command.commandId) //commandId
    stream.writeInt(command.subTick) //subTick
  }
}

module.exports = LogicAllianceSettingsChangedCommand
