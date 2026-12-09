import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompraEntradas } from './compra-entradas';

describe('CompraEntradas', () => {
  let component: CompraEntradas;
  let fixture: ComponentFixture<CompraEntradas>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompraEntradas],
    }).compileComponents();

    fixture = TestBed.createComponent(CompraEntradas);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
