//CoC1.70 ARMv7 native decode VM0x758e0
class LogicRequestAllianceUnitsCommand {
  static type = 511

  static decode(stream) {
    const subTick = stream.readInt() //commandSubTick
    return { type: 511, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicRequestAllianceUnitsCommand
