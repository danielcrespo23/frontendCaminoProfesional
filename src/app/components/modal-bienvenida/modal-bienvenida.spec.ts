import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ModalBienvenida } from './modal-bienvenida';

describe('ModalBienvenida', () => {
  let component: ModalBienvenida;
  let fixture: ComponentFixture<ModalBienvenida>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalBienvenida],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ModalBienvenida);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
