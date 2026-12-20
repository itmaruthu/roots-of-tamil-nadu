import { timelineButton } from './modules/travel-book.js';

const target = document.getElementById('save-route');
const days = JSON.parse(target.dataset.days).map((stops,i) => ({
  title: target.dataset.name + ' · Day ' + (i+1),
  detail: stops.join(' → ')
}));
const control = timelineButton('Travel guides', days);
control.querySelector('button').textContent = 'Save route to My trips';
target.append(control);
