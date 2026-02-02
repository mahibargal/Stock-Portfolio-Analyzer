import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Chart } from 'chart.js';
import { appConstant } from 'src/app/app.constants';

@Component({
  selector: 'app-portfolio',
  templateUrl: './portfolio.component.html',
  styleUrls: ['./portfolio.component.css']
})
export class PortfolioComponent implements OnInit {

  @ViewChild('chartCanvas') chartCanvas!: ElementRef<HTMLCanvasElement>;
  startDate = '2025-01-20';
  endDate = '2026-01-17';
  minStartDate = this.startDate;
  maxEndDate = this.endDate;

  investmentAmount:number = 10000;
  errorMessage:string = '';
  showResults:boolean = false;

  chart!: Chart;

  //data mported from csv for stocks id
  stockList = [
    { id: '13', symbol: 'AAPL', name: 'Apple Inc.', checked: false },
    { id: '40359100', symbol: 'GOOG', name: 'Alphabet Inc.', checked: false },
    { id: '5094', symbol: 'MSFT', name: 'Microsoft Corporation', checked: false },
    { id: '5350', symbol: 'NVDA', name: 'NVIDIA Corporation', checked: false },
    { id:"7458", symbol: "SPX", name: "S&P 500 Index" }
  ];

finalValue:number = 0;
totalReturn:number = 0;
returnPercentage:number = 0;

//   const stockIdentifiers = {
//     "13": { symbol: "AAPL", name: "Apple Inc." },
//     "40359100": { symbol: "GOOG", name: "Alphabet Inc." },
//     "5094": { symbol: "MSFT", name: "Microsoft Corporation" },
//     "5350": { symbol: "NVDA", name: "NVIDIA Corporation" },
//     "7458": { symbol: "SPX", name: "S&P 500 Index" }
// };


  //csv imported data of stock prices
  stockPrices = appConstant.stockPrices;
 
  ngOnInit() {}

  //fn to check uncheck stock
  toggleStock(stock: any) {
    stock.checked = !stock.checked;
  }

  renderChart(portfolioData: { date: string; value: number }[]) {
    if (this.chart) {
      this.chart.destroy();
    }
  
    const labels = portfolioData.map(d => d.date);
    const data = portfolioData.map(d => d.value);
  
    const ctx = this.chartCanvas.nativeElement.getContext('2d');
  
    this.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Portfolio Value ($)',
          data,
          borderColor: 'green',
          backgroundColor: 'rgba(102, 126, 234, 0.1)',
          borderWidth: 3,
          fill: true,
          lineTension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: '#667eea',
          pointHoverBorderColor: 'white',
          pointHoverBorderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: 2,
  
        legend: {
          display: true,
          labels: {
            fontSize: 14,
            fontStyle: 'bold',
            fontColor: '#333'
          }
        },
  
        tooltips: { 
          backgroundColor: 'rgba(0,0,0,0.8)',
          padding: 12,
          titleFontSize: 14,
          titleFontStyle: 'bold',
          bodyFontSize: 13,
          mode: 'index',
          intersect: false,
          callbacks: {
            label: function (tooltipItem) {
              return 'Value: $' + tooltipItem.yLabel.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
              });
            }
          }
        },
  
        scales: {
          xAxes: [{
            display: true,
            gridLines: {
              display: false
            },
            scaleLabel: {
              display: true,
              labelString: 'Date',
              fontSize: 14,
              fontStyle: 'bold',
              fontColor: '#333'
            },
            ticks: {
              maxTicksLimit: 10,
              fontColor: '#666',
              fontSize: 11
            }
          }],
          yAxes: [{
            display: true,
            gridLines: {
              color: 'rgba(0,0,0,0.05)'
            },
            scaleLabel: {
              display: true,
              labelString: 'Portfolio Value ($)',
              fontSize: 14,
              fontStyle: 'bold',
              fontColor: '#333'
            },
            ticks: {
              fontColor: '#666',
              fontSize: 11,
              callback: function (value) {
                return '$' + value.toLocaleString('en-US');
              }
            }
          }]
        }
      }
    });
  }
  
  

  showError(msg: string) {
    this.errorMessage = msg;
    this.showResults = false;
  }

  calculatePortfolioValue(stockIds: string[],startDate: string,endDate: string,investmentAmount: number): { date: string; value: number }[] {
  
    const investmentPerStock = investmentAmount / stockIds.length;
    const portfolioData: { date: string; value: number }[] = [];
  
    const start = new Date(startDate);
    const end = new Date(endDate);
  
    // 1️⃣ Collect all unique dates
    const allDates = new Set<string>();
  
    stockIds.forEach(id => {
      if (this.stockPrices[id]) {
        this.stockPrices[id].forEach((price: any) => {
          const priceDate = new Date(price.date);
          if (priceDate >= start && priceDate <= end) {
            allDates.add(price.date);
          }
        });
      }
    });
  
    // 2️⃣ Sort dates
    const sortedDates = Array.from(allDates).sort(
      (a, b) => new Date(a).getTime() - new Date(b).getTime()
    );
  
    // 3️⃣ Calculate shares at start date
    const shares: { [key: string]: number } = {};
  
    stockIds.forEach(id => {
      const startPrice = this.getClosestPrice(id, startDate);
      if (startPrice) {
        shares[id] = investmentPerStock / startPrice;
      }
    });
  
    // 4️⃣ Calculate portfolio value for each date
    sortedDates.forEach(date => {
      let totalValue = 0;
  
      stockIds.forEach(id => {
        if (shares[id]) {
          const price = this.getClosestPrice(id, date);
          if (price) {
            totalValue += shares[id] * price;
          }
        }
      });
  
      portfolioData.push({
        date,
        value: Number(totalValue.toFixed(2))
      });
    });
  
    return portfolioData;
  }


  getClosestPrice(stockId: string, targetDate: string): number | null {
    if (!this.stockPrices[stockId]) return null;
  
    const target = new Date(targetDate);
    let closestPrice: number | null = null;
    let minDiff = Infinity;
  
    this.stockPrices[stockId].forEach((price: any) => {
      const priceDate = new Date(price.date);
      const diff = Math.abs(priceDate.getTime() - target.getTime());
  
      if (diff < minDiff && priceDate <= target) {
        minDiff = diff;
        closestPrice = price.close;
      }
    });
  
    return closestPrice;
  }

  calculatePortfolio() {
    const selectedStockIds = this.stockList
      .filter(s => s.checked)
      .map(s => s.id);
  
    if (!selectedStockIds.length) {
      this.showError('Please select at least one stock');
      return;
    }
  
    const portfolioData = this.calculatePortfolioValue(
      selectedStockIds,
      this.startDate,
      this.endDate,
      this.investmentAmount
    );
  
    if (!portfolioData.length) {
      this.showError('No data available for selected date range');
      return;
    }
  
    this.finalValue = portfolioData[portfolioData.length - 1].value;
  
    this.totalReturn = this.finalValue - this.investmentAmount;
  
    //RETURN PERCENTAGE
    this.returnPercentage =
      (this.totalReturn / this.investmentAmount) * 100;
  
    this.showResults = true;
    this.errorMessage = '';
  
    this.renderChart(portfolioData);
  }
  
    
}
