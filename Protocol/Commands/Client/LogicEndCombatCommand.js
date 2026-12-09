//CoC1.70 ARMv7 native decode at VM0x75028
class LogicEndCombatCommand {
  static type = 603

  static decode(stream) {
    const type = 603 //commandType
    const subTick = stream.readInt() //commandSubTick
    return { type, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicEndCombatCommand
