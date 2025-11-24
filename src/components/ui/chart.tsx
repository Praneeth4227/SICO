"use client"

import * as React from "react"
import {
  CartesianGrid,
  Line,
  LineChart,
  Bar,
  BarChart,
  Pie,
  PieChart,
  RadialBar,
  RadialBarChart,
  Area,
  AreaChart,
} from "recharts"

import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

// Helper to get the color from CSS variables
function getCSSVariable(variable: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(variable)
}

// Chart components
const ChartLine = React.forwardRef<
  React.ElementRef<typeof LineChart>,
  React.ComponentPropsWithoutRef<typeof LineChart> & {
    config: ChartConfig
    data: Record<string, string | number>[]
  }
>(({ config, data, ...props }, ref) => {
  const chartColors = React.useMemo(() => {
    return Object.keys(config).map((key) =>
      getCSSVariable(`--color-${key.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase()}`)
    )
  }, [config])

  return (
    <LineChart ref={ref} data={data} {...props}>
      <CartesianGrid vertical={false} />
      <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
      <ChartLegend content={<ChartLegendContent />} />
      {Object.entries(config).map(([key, item]) => (
        <Line
          key={key}
          dataKey={key}
          stroke={`hsl(var(--color-${key.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase()}))`}
          type="monotone"
          {...item.props}
        />
      ))}
    </LineChart>
  )
})
ChartLine.displayName = "ChartLine"

const ChartBar = React.forwardRef<
  React.ElementRef<typeof BarChart>,
  React.ComponentPropsWithoutRef<typeof BarChart> & {
    config: ChartConfig
    data: Record<string, string | number>[]
  }
>(({ config, data, ...props }, ref) => {
  const chartColors = React.useMemo(() => {
    return Object.keys(config).map((key) =>
      getCSSVariable(`--color-${key.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase()}`)
    )
  }, [config])

  return (
    <BarChart ref={ref} data={data} {...props}>
      <CartesianGrid vertical={false} />
      <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
      <ChartLegend content={<ChartLegendContent />} />
      {Object.entries(config).map(([key, item]) => (
        <Bar
          key={key}
          dataKey={key}
          fill={`hsl(var(--color-${key.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase()}))`}
          {...item.props}
        />
      ))}
    </BarChart>
  )
})
ChartBar.displayName = "ChartBar"

const ChartArea = React.forwardRef<
  React.ElementRef<typeof AreaChart>,
  React.ComponentPropsWithoutRef<typeof AreaChart> & {
    config: ChartConfig
    data: Record<string, string | number>[]
  }
>(({ config, data, ...props }, ref) => {
  const chartColors = React.useMemo(() => {
    return Object.keys(config).map((key) =>
      getCSSVariable(`--color-${key.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase()}`)
    )
  }, [config])

  return (
    <AreaChart ref={ref} data={data} {...props}>
      <CartesianGrid vertical={false} />
      <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
      <ChartLegend content={<ChartLegendContent />} />
      {Object.entries(config).map(([key, item]) => (
        <Area
          key={key}
          dataKey={key}
          fill={`hsl(var(--color-${key.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase()}))`}
          stroke={`hsl(var(--color-${key.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase()}))`}
          {...item.props}
        />
      ))}
    </AreaChart>
  )
})
ChartArea.displayName = "ChartArea"

const ChartPie = React.forwardRef<
  React.ElementRef<typeof PieChart>,
  React.ComponentPropsWithoutRef<typeof PieChart> & {
    config: ChartConfig
    data: Record<string, string | number>[]
  }
>(({ config, data, ...props }, ref) => {
  const chartColors = React.useMemo(() => {
    return Object.keys(config).map((key) =>
      getCSSVariable(`--color-${key.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase()}`)
    )
  }, [config])

  return (
    <PieChart ref={ref} {...props}>
      <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
      <ChartLegend content={<ChartLegendContent />} />
      {Object.entries(config).map(([key, item]) => (
        <Pie
          key={key}
          dataKey={key}
          fill={`hsl(var(--color-${key.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase()}))`}
          {...item.props}
        />
      ))}
    </PieChart>
  )
})
ChartPie.displayName = "ChartPie"

const ChartRadialBar = React.forwardRef<
  React.ElementRef<typeof RadialBarChart>,
  React.ComponentPropsWithoutRef<typeof RadialBarChart> & {
    config: ChartConfig
    data: Record<string, string | number>[]
  }
>(({ config, data, ...props }, ref) => {
  const chartColors = React.useMemo(() => {
    return Object.keys(config).map((key) =>
      getCSSVariable(`--color-${key.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase()}`)
    )
  }, [config])

  return (
    <RadialBarChart ref={ref} data={data} {...props}>
      <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
      <ChartLegend content={<ChartLegendContent />} />
      {Object.entries(config).map(([key, item]) => (
        <RadialBar
          key={key}
          dataKey={key}
          fill={`hsl(var(--color-${key.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase()}))`}
          {...item.props}
        />
      ))}
    </RadialBarChart>
  )
})
ChartRadialBar.displayName = "ChartRadialBar"

type ChartVariant = "line" | "bar" | "area" | "pie" | "radialbar"

const Chart = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    config: ChartConfig
    data: Record<string, string | number>[]
    variant?: ChartVariant
    initialVariant?: ChartVariant
  }
>(({ config, data, variant, initialVariant, className, ...props }, ref) => {
  const [activeVariant, setActiveVariant] = React.useState<ChartVariant>(
    variant || initialVariant || "line"
  )

  const ChartComponent = React.useMemo(() => {
    switch (activeVariant) {
      case "line":
        return ChartLine
      case "bar":
        return ChartBar
      case "area":
        return ChartArea
      case "pie":
        return ChartPie
      case "radialbar":
        return ChartRadialBar
      default:
        return ChartLine
    }
  }, [activeVariant])

  return (
    <div
      ref={ref}
      className={cn("flex flex-col", className)}
      {...props}
    >
      {initialVariant && (
        <Select value={activeVariant} onValueChange={setActiveVariant}>
          <SelectTrigger className="w-[160px] self-end">
            <SelectValue placeholder="Select a chart" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="line">Line Chart</SelectItem>
            <SelectItem value="bar">Bar Chart</SelectItem>
            <SelectItem value="area">Area Chart</SelectItem>
            <SelectItem value="pie">Pie Chart</SelectItem>
            <SelectItem value="radialbar">Radial Bar Chart</SelectItem>
          </SelectContent>
        </Select>
      )}
      <ChartContainer config={config} className="mt-4">
        <ChartComponent config={config} data={data} />
      </ChartContainer>
    </div>
  )
})
Chart.displayName = "Chart"

export { Chart }