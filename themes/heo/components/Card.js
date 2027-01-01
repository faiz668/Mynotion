const Card = ({ children, headerSlot, className, style }) => {
  return (
    <div
      style={style}
      className={`${className || ''} card border rounded-xl lg:p-5 p-4`}>
      <>{headerSlot}</>
      <section>{children}</section>
    </div>
  )
}
export default Card
