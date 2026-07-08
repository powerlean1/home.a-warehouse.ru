export function BottomTabBar() {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-safe">
      <div
        className="mb-4 h-[62px] w-[296px] rounded-[30px] bg-surface-nav/90 shadow-[0_0_2px_rgba(0,0,0,0.1)] backdrop-blur-[7.5px]"
        aria-hidden
      />
    </div>
  )
}
