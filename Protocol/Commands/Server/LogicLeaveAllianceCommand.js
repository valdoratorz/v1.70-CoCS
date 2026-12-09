//CoC1.70 ARMv7 decode VM0x77150; server base VM0x771d0
class LogicLeaveAllianceCommand {
  static type = 2

  static decode(stream) {
    const allianceHighId = stream.readInt() //allianceHighId
    const allianceLowId = stream.readInt() //allianceLowId
    const commandId = stream.readInt() //commandId
    const subTick = stream.readInt() //subTick
    return { type: 2, allianceHighId, allianceLowId, commandId, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.allianceHighId) //allianceHighId
    stream.writeInt(command.allianceLowId) //allianceLowId
    stream.writeInt(command.commandId) //commandId
    stream.writeInt(command.subTick) //subTick
  }
}

module.exports = LogicLeaveAllianceCommand
