//CoC1.70 ARMv7 decode VM0xa46b8; server base VM0x771d0
class LogicChangeAllianceRoleCommand {
  static type = 8

  static decode(stream) {
    const allianceHighId = stream.readInt() //allianceHighId
    const allianceLowId = stream.readInt() //allianceLowId
    const role = stream.readInt() //role
    const commandId = stream.readInt() //commandId
    const subTick = stream.readInt() //subTick
    return { type: 8, allianceHighId, allianceLowId, role, commandId, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.allianceHighId) //allianceHighId
    stream.writeInt(command.allianceLowId) //allianceLowId
    stream.writeInt(command.role) //role
    stream.writeInt(command.commandId) //commandId
    stream.writeInt(command.subTick) //subTick
  }
}

module.exports = LogicChangeAllianceRoleCommand
